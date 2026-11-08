import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { Branch, Order, OrderDetail, Role, User } from '../models/index';

const BRANCH_ID = '22222222-2222-2222-2222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-3333-3333-333333333333';
const PASSWORD = 'Password123!';

let adminCookie: string;
let clientCookie: string;

const createBranch = (id: string, name: string) =>
  Branch.create({
    id,
    name,
    street: 'Test',
    number: '123',
    city: 'Test City',
    phone: '1234567890',
    imageUrl: 'http://test.com/image.png',
    isActive: true,
  });

const createOrderAt = (
  creationDate: Date,
  branchId = BRANCH_ID,
  currentStatus = 'Pendiente',
) =>
  Order.create({
    userId: null,
    branchId,
    deliveryAddress: 'Test Address 123',
    currentStatus,
    total: 1000,
    discount: 0,
    paymentMethod: 'Efectivo',
    creationDate,
  });

describe('GET /api/admin/reports/orders/by-day', () => {
  beforeAll(async () => {
    await createBranch(BRANCH_ID, 'Sucursal Reportes Día');
    await createBranch(OTHER_BRANCH_ID, 'Sucursal Reportes Día 2');

    const password = await bcrypt.hash(PASSWORD, 10);
    const clientRole = await Role.create({ name: 'usuario' });
    const adminRole = await Role.create({ name: 'administrador' });

    await User.create({
      first_name: 'Cliente',
      last_name: 'Reporte',
      email: 'byday-client@example.com',
      password,
      phone: '1234567890',
      isActive: true,
      roleId: clientRole.id,
      branchId: BRANCH_ID,
    });

    await User.create({
      first_name: 'Admin',
      last_name: 'Reporte',
      email: 'byday-admin@example.com',
      password,
      phone: '1234567891',
      isActive: true,
      roleId: adminRole.id,
      branchId: BRANCH_ID,
    });

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'byday-client@example.com',
      password: PASSWORD,
    });
    clientCookie = clientLogin.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'byday-admin@example.com',
      password: PASSWORD,
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await OrderDetail.destroy({ where: {}, force: true });
    await Order.destroy({ where: {}, force: true });
  });

  it('requiere sesión de administrador', async () => {
    await request(app).get('/api/admin/reports/orders/by-day').expect(401);

    await request(app)
      .get('/api/admin/reports/orders/by-day')
      .set('Cookie', clientCookie)
      .expect(403);
  });

  it('devuelve todos los días del mes, con ceros incluidos', async () => {
    await createOrderAt(new Date('2025-01-10T12:00:00-03:00'));

    const response = await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'month', month: '2025-01' })
      .set('Cookie', adminCookie)
      .expect(200);

    expect(response.body.data).toHaveLength(31);
    expect(response.body.totals).toEqual({ ordersCount: 1, days: 31 });
    expect(response.body.data[0]).toEqual({
      date: '2025-01-01',
      ordersCount: 0,
    });

    const day = response.body.data.find(
      (row: { date: string }) => row.date === '2025-01-10',
    );
    expect(day?.ordersCount).toBe(1);
  });

  it('cuenta varios pedidos del mismo día', async () => {
    await createOrderAt(new Date('2025-02-03T10:00:00-03:00'));
    await createOrderAt(new Date('2025-02-03T18:00:00-03:00'));
    await createOrderAt(new Date('2025-02-04T09:00:00-03:00'));

    const response = await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'month', month: '2025-02' })
      .set('Cookie', adminCookie)
      .expect(200);

    const byDate = new Map(
      response.body.data.map(
        (row: { date: string; ordersCount: number }) => [
          row.date,
          row.ordersCount,
        ],
      ),
    );

    expect(byDate.get('2025-02-03')).toBe(2);
    expect(byDate.get('2025-02-04')).toBe(1);
    expect(response.body.totals.ordersCount).toBe(3);
  });

  it('agrupa con la fecha de Argentina, no con UTC', async () => {
    // 23:30 del 15/01 en Argentina = 02:30 UTC del 16/01.
    await createOrderAt(new Date('2025-01-15T23:30:00-03:00'));

    const response = await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'month', month: '2025-01' })
      .set('Cookie', adminCookie)
      .expect(200);

    const day = response.body.data.find(
      (row: { date: string }) => row.date === '2025-01-15',
    );
    expect(day?.ordersCount).toBe(1);

    const nextDay = response.body.data.find(
      (row: { date: string }) => row.date === '2025-01-16',
    );
    expect(nextDay?.ordersCount).toBe(0);
  });

  it('filtra por sucursal', async () => {
    await createOrderAt(new Date('2025-03-05T12:00:00-03:00'), BRANCH_ID);
    await createOrderAt(
      new Date('2025-03-05T13:00:00-03:00'),
      OTHER_BRANCH_ID,
    );

    const response = await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'month', month: '2025-03', branchId: BRANCH_ID })
      .set('Cookie', adminCookie)
      .expect(200);

    expect(response.body.totals.ordersCount).toBe(1);
    const day = response.body.data.find(
      (row: { date: string }) => row.date === '2025-03-05',
    );
    expect(day?.ordersCount).toBe(1);
  });

  it('devuelve 7 días para una semana', async () => {
    const response = await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'week', month: '2025-01', week: 2 })
      .set('Cookie', adminCookie)
      .expect(200);

    expect(response.body.data).toHaveLength(7);
    expect(response.body.totals.days).toBe(7);
    expect(response.body.data[0].date).toBe('2025-01-08');
  });

  it('incluye los pedidos cancelados en el total', async () => {
    await createOrderAt(
      new Date('2025-04-10T12:00:00-03:00'),
      BRANCH_ID,
      'Cancelado',
    );

    const response = await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'month', month: '2025-04' })
      .set('Cookie', adminCookie)
      .expect(200);

    expect(response.body.totals.ordersCount).toBe(1);
  });

  it('rechaza un mes con formato inválido', async () => {
    await request(app)
      .get('/api/admin/reports/orders/by-day')
      .query({ period: 'month', month: '2025-13-01' })
      .set('Cookie', adminCookie)
      .expect(400);
  });
});
