import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  Order,
  Role,
  StatusHistory,
  User,
} from '../models/index';

const BRANCH_A = '44444444-4444-4444-4444-444444444444';
const BRANCH_B = '55555555-5555-5555-5555-555555555555';

type StatusEvent = [status: string, offsetSeconds: number];

const FIFTY_MINUTE_EVENTS: StatusEvent[] = [
  ['Pendiente', 0],
  ['Confirmado', 1],
  ['En preparación', 601],
  ['Listo para entregar', 901],
  ['Despachado', 1201],
  ['En camino', 1801],
  ['Entregado', 3001],
];

const HUNDRED_MINUTE_EVENTS: StatusEvent[] = [
  ['Pendiente', 0],
  ['Confirmado', 1],
  ['En preparación', 1201],
  ['Listo para entregar', 1801],
  ['Despachado', 2401],
  ['En camino', 3601],
  ['Entregado', 6001],
];

let adminCookie: string;
let clientCookie: string;

const currentMonthBase = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0);
};

const currentMonthParam = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const createDeliveredOrder = async (
  branchId: string,
  events: StatusEvent[],
  options: { base?: Date; creationDate?: Date } = {},
) => {
  const order = await Order.create({
    branchId,
    currentStatus: 'Entregado',
    total: 1000,
    ...(options.creationDate ? { creationDate: options.creationDate } : {}),
  });

  const base = options.base ?? currentMonthBase();
  await StatusHistory.bulkCreate(
    events.map(([status, offsetSeconds]) => ({
      orderId: order.id,
      status,
      dateTime: new Date(base.getTime() + offsetSeconds * 1000),
    })),
  );

  return order;
};

describe('Reporte admin de tiempos de pedidos', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_A,
      name: 'Sucursal Tiempos A',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });
    await Branch.create({
      id: BRANCH_B,
      name: 'Sucursal Tiempos B',
      street: 'Test',
      number: '456',
      city: 'Test City',
      phone: '1234567891',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const password = await bcrypt.hash('Password123!', 10);

    const clientRole = await Role.create({ name: 'usuario' });
    await User.create({
      first_name: 'Test',
      last_name: 'Cliente',
      email: 'ordertimingclient@example.com',
      password,
      phone: '1234567890',
      active: true,
      roleId: clientRole.id,
      branchId: BRANCH_A,
    });

    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'ordertimingadmin@example.com',
      password,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A,
    });

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'ordertimingclient@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'ordertimingadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await StatusHistory.destroy({ where: {}, force: true });
    await Order.destroy({ where: {}, force: true });
  });

  it('calcula etapas y Confirmado→Entregado, ponderando el total por pedido', async () => {
    await createDeliveredOrder(BRANCH_A, FIFTY_MINUTE_EVENTS);
    await createDeliveredOrder(BRANCH_A, FIFTY_MINUTE_EVENTS);
    await createDeliveredOrder(BRANCH_B, HUNDRED_MINUTE_EVENTS);

    const response = await request(app)
      .get('/api/admin/reports/orders/status-times')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.scope.ordersCount).toBe(3);
    expect(response.body.scope.confirmedToDelivered).toMatchObject({
      avgSeconds: 4000,
      avgMinutes: 66.7,
      ordersCount: 3,
    });

    expect(response.body.scope.stages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fromStatus: 'Confirmado',
          toStatus: 'En preparación',
          avgSeconds: 800,
          ordersCount: 3,
        }),
        expect.objectContaining({
          fromStatus: 'En camino',
          toStatus: 'Entregado',
          avgSeconds: 1600,
          ordersCount: 3,
        }),
      ]),
    );
    expect(
      response.body.scope.stages.some(
        (stage: { fromStatus: string; toStatus: string }) =>
          stage.fromStatus === 'Pendiente' && stage.toStatus === 'Confirmado',
      ),
    ).toBe(false);

    expect(response.body.branches).toHaveLength(2);
    expect(response.body.branches[0]).toMatchObject({
      branchId: BRANCH_B,
      branchName: 'Sucursal Tiempos B',
      ordersCount: 1,
      confirmedToDelivered: { avgSeconds: 6000, ordersCount: 1 },
    });
    expect(response.body.branches[1]).toMatchObject({
      branchId: BRANCH_A,
      branchName: 'Sucursal Tiempos A',
      ordersCount: 2,
      confirmedToDelivered: { avgSeconds: 3000, ordersCount: 2 },
    });
    expect(response.body.totals).toMatchObject({
      branchName: 'Todas las sucursales',
      ordersCount: 3,
      confirmedToDelivered: { avgSeconds: 4000, ordersCount: 3 },
    });
  });

  it('filtra el alcance por sucursal sin perder la comparativa general', async () => {
    await createDeliveredOrder(BRANCH_A, FIFTY_MINUTE_EVENTS);
    await createDeliveredOrder(BRANCH_B, HUNDRED_MINUTE_EVENTS);

    const response = await request(app)
      .get(`/api/admin/reports/orders/status-times?branchId=${BRANCH_A}`)
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.scope).toMatchObject({
      branchId: BRANCH_A,
      branchName: 'Sucursal Tiempos A',
      ordersCount: 1,
      confirmedToDelivered: { avgSeconds: 3000, ordersCount: 1 },
    });
    expect(response.body.branches).toHaveLength(2);
    expect(response.body.totals).toMatchObject({
      ordersCount: 2,
      confirmedToDelivered: { avgSeconds: 4500, ordersCount: 2 },
    });
  });

  it('calcula el tiempo promedio de entrega desde la creación del pedido', async () => {
    const base = currentMonthBase();
    await createDeliveredOrder(BRANCH_A, FIFTY_MINUTE_EVENTS, {
      base,
      creationDate: base,
    });

    const response = await request(app)
      .get(
        `/api/admin/reports/orders/avg-delivery-time?period=month&month=${currentMonthParam()}`,
      )
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      avgSeconds: 3001,
      ordersCount: 1,
    });
  });

  it('excluye pedidos no entregados', async () => {
    await createDeliveredOrder(BRANCH_A, FIFTY_MINUTE_EVENTS);
    await Order.create({
      branchId: BRANCH_A,
      currentStatus: 'En camino',
      total: 1000,
    });

    const response = await request(app)
      .get('/api/admin/reports/orders/status-times')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.scope.ordersCount).toBe(1);
    expect(response.body.totals.ordersCount).toBe(1);
  });

  it('filtra por fecha de entrega y no por fecha de creación', async () => {
    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15, 12, 0, 0, 0);
    await createDeliveredOrder(BRANCH_A, FIFTY_MINUTE_EVENTS, {
      base: previousMonth,
      creationDate: currentMonthBase(),
    });

    const response = await request(app)
      .get(`/api/admin/reports/orders/status-times?period=month&month=${currentMonthParam()}`)
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.scope.ordersCount).toBe(0);
    expect(response.body.branches).toEqual([]);
    expect(response.body.totals.ordersCount).toBe(0);
  });

  it('rechaza branchId y período inválidos con 400', async () => {
    const badBranch = await request(app)
      .get('/api/admin/reports/orders/status-times?branchId=no-uuid')
      .set('Cookie', adminCookie);
    expect(badBranch.status).toBe(400);

    const badPeriod = await request(app)
      .get('/api/admin/reports/orders/status-times?period=year')
      .set('Cookie', adminCookie);
    expect(badPeriod.status).toBe(400);
  });

  it('rechaza sin sesión y a usuarios no administradores', async () => {
    const anonymous = await request(app).get('/api/admin/reports/orders/status-times');
    expect(anonymous.status).toBe(401);

    const forbidden = await request(app)
      .get('/api/admin/reports/orders/status-times')
      .set('Cookie', clientCookie);
    expect(forbidden.status).toBe(403);
  });
});
