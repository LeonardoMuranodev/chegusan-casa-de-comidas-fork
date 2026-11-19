import { describe, it, expect, beforeAll, vi, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Category, Product, Order } from '../models/index';
import bcrypt from 'bcryptjs';
import {
  findNearestBranchWithDuration,
  getRouteDurationSeconds,
  type OsrmConfig,
} from '../utils/osrm';
import {
  buildEstimatedDeliveryAt,
  haversineTripMinutes,
  maxPrepMinutes,
} from '../utils/deliveryEstimate';
import { createTestSettings } from './testSettings';

const baseConfig: OsrmConfig = {
  baseUrl: 'https://router.project-osrm.org',
  profile: 'driving',
  timeoutMs: 2000,
  enabled: true,
  topCandidates: 5,
  haversineFallbackEnabled: true,
  fallbackSpeedKmh: 30,
};

const tableOk = (durations: (number | null)[]) =>
  new Response(JSON.stringify({ code: 'Ok', durations: [durations], distances: [durations] }), {
    status: 200,
  });

const routeOk = (duration: number) =>
  new Response(JSON.stringify({ code: 'Ok', routes: [{ duration }] }), { status: 200 });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('deliveryEstimate helpers', () => {
  it('toma el prep máximo (cocina en paralelo) y defaultea a 10', () => {
    expect(maxPrepMinutes([5, 15, 8])).toBe(15);
    expect(maxPrepMinutes([])).toBe(10);
    expect(maxPrepMinutes([null, undefined])).toBe(10);
  });

  it('convierte distancia lineal en minutos con velocidad configurable', () => {
    // ~11.1 km a 30 km/h ≈ 23 min
    const mins = haversineTripMinutes(-34.6, -58.38, -34.7, -58.38, 30);
    expect(mins).toBeGreaterThanOrEqual(20);
    expect(mins).toBeLessThanOrEqual(26);
    // a mayor velocidad, menos minutos
    expect(haversineTripMinutes(-34.6, -58.38, -34.7, -58.38, 60)).toBeLessThan(mins);
  });

  it('arma el ETA como base + prep + viaje', () => {
    const base = new Date('2026-10-06T12:00:00Z');
    expect(buildEstimatedDeliveryAt(base, 15, 20).toISOString()).toBe('2026-10-06T12:35:00.000Z');
    // sin viaje (retiro): solo prep
    expect(buildEstimatedDeliveryAt(base, 15, null).toISOString()).toBe('2026-10-06T12:15:00.000Z');
  });
});

describe('OSRM con duración', () => {
  it('findNearestBranchWithDuration devuelve rama y segundos', async () => {
    const fetchFn = vi.fn().mockResolvedValue(tableOk([0, 900, 300]));
    const found = await findNearestBranchWithDuration(
      -34.6,
      -58.38,
      [
        { id: 'a', latitude: -34.6, longitude: -58.4 },
        { id: 'b', latitude: -34.61, longitude: -58.41 },
      ],
      fetchFn,
      baseConfig,
    );
    expect(found?.branch.id).toBe('b');
    expect(found?.durationSeconds).toBe(300);
  });

  it('getRouteDurationSeconds parsea route/v1', async () => {
    const fetchFn = vi.fn().mockResolvedValue(routeOk(1250));
    const seconds = await getRouteDurationSeconds(-34.6, -58.38, -34.61, -58.41, fetchFn, baseConfig);
    expect(seconds).toBe(1250);
    expect(fetchFn.mock.calls[0][0]).toContain('/route/v1/driving/');
  });
});

describe('Estimación en pedidos (pickup, sin red)', () => {
  let userCookie: string;
  let adminCookie: string;
  let testBranchId: string;
  let fastProductId: string;
  let slowProductId: string;

  beforeAll(async () => {
    vi.stubEnv('OSRM_ENABLED', 'false');
    vi.stubEnv('OSRM_HAVERSINE_FALLBACK', 'false');
    await sequelize.sync({ force: true });
    await createTestSettings();

    const branch = await Branch.create({
      name: 'Branch ETA',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });
    testBranchId = branch.id;

    const category = await Category.create({ name: 'ETA Cat', imageUrl: 'http://test.com/cat.png' });
    const fast = await Product.create({
      name: 'Fast Food',
      description: 't',
      price: 1000,
      imageUrl: 'http://test.com/image.png',
      isAvailable: true,
      categoryId: category.id,
      stock: 10,
      prepTimeMinutes: 5,
    });
    const slow = await Product.create({
      name: 'Slow Food',
      description: 't',
      price: 2000,
      imageUrl: 'http://test.com/image.png',
      isAvailable: true,
      categoryId: category.id,
      stock: 10,
      prepTimeMinutes: 15,
    });
    fastProductId = fast.id;
    slowProductId = slow.id;

    const userRole = await Role.create({ name: 'usuario' });
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Eta',
      last_name: 'User',
      email: 'etauser@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: userRole.id,
      branchId: branch.id,
    });
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'etauser@example.com',
      password: 'Password123!',
    });
    userCookie = loginRes.headers['set-cookie'][0];

    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Eta',
      last_name: 'Admin',
      email: 'etaadmin@example.com',
      password: hashedPassword,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });
    const adminLoginRes = await request(app).post('/api/auth/login').send({
      email: 'etaadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLoginRes.headers['set-cookie'][0];
  });

  it('createOrder persiste prep max y ETA sin viaje en retiro', async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Cookie', userCookie)
      .send({
        branchId: testBranchId,
        paymentMethod: 'Efectivo',
        items: [
          { productId: fastProductId, quantity: 1 },
          { productId: slowProductId, quantity: 2 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.data.estimatedPrepMin).toBe(15);
    expect(response.body.data.estimatedTripMin).toBeNull();
    const creation = new Date(response.body.data.creationDate).getTime();
    const eta = new Date(response.body.data.estimatedDeliveryAt).getTime();
    expect(eta - creation).toBe(15 * 60_000);
  });

  it('preview devuelve la misma cuenta sin crear pedido', async () => {
    const before = await Order.count();
    const response = await request(app)
      .post('/api/orders/estimate-preview')
      .set('Cookie', userCookie)
      .send({
        branchId: testBranchId,
        items: [
          { productId: fastProductId, quantity: 1 },
          { productId: slowProductId, quantity: 1 },
        ],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.prepMinutes).toBe(15);
    expect(response.body.data.tripMinutes).toBeNull();
    expect(response.body.data.totalMinutes).toBe(15);
    expect(response.body.data.branchId).toBe(testBranchId);
    expect(await Order.count()).toBe(before);
  });

  it('al pasar a En camino con viaje conocido el ETA se acorta a ahora + viaje', async () => {
    const order = await Order.create({
      userId: null,
      branchId: testBranchId,
      currentStatus: 'Despachado',
      total: 1000,
      discount: 0,
      paymentMethod: 'Efectivo',
      creationDate: new Date(Date.now() - 60 * 60_000),
      estimatedPrepMin: 15,
      estimatedTripMin: 20,
      estimatedDeliveryAt: new Date(Date.now() + 30 * 60_000),
    });

    const before = Date.now();
    const response = await request(app)
      .patch(`/api/admin/orders/${order.id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: 'En camino' });

    expect(response.status).toBe(200);
    const eta = new Date(response.body.data.estimatedDeliveryAt).getTime();
    expect(eta).toBeGreaterThanOrEqual(before + 20 * 60_000 - 5000);
    expect(eta).toBeLessThanOrEqual(Date.now() + 20 * 60_000 + 5000);
  });

  it('al pasar a En camino sin viaje conserva el ETA original', async () => {
    const originalEta = new Date(Date.now() + 15 * 60_000);
    const order = await Order.create({
      userId: null,
      branchId: testBranchId,
      currentStatus: 'Despachado',
      total: 1000,
      discount: 0,
      paymentMethod: 'Efectivo',
      creationDate: new Date(),
      estimatedPrepMin: 15,
      estimatedTripMin: null,
      estimatedDeliveryAt: originalEta,
    });

    const response = await request(app)
      .patch(`/api/admin/orders/${order.id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: 'En camino' });

    expect(response.status).toBe(200);
    expect(new Date(response.body.data.estimatedDeliveryAt).getTime()).toBe(originalEta.getTime());
  });
});
