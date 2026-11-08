import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { sequelize, Branch, Order, Role, User } from '../models/index';

const BRANCH_ID = '22222222-2222-2222-2222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-3333-3333-333333333333';
const REASON = 'El cliente pidió cancelar por demora en la entrega';

let adminCookie: string;

const createOrder = (overrides: Partial<Order> = {}) =>
  Order.create({
    userId: null,
    branchId: BRANCH_ID,
    currentStatus: 'Cancelado',
    total: 1500,
    discount: 0,
    paymentMethod: 'Efectivo',
    creationDate: new Date(),
    cancellationReason: REASON,
    ...overrides,
  });

describe('Reporte admin de pedidos cancelados', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Cancelaciones',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    await Branch.create({
      id: OTHER_BRANCH_ID,
      name: 'Otra Sucursal',
      street: 'Otra',
      number: '456',
      city: 'Test City',
      phone: '1234567892',
      imageUrl: 'http://test.com/image2.png',
      isActive: true,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'cancelledreportadmin@example.com',
      password,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_ID,
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'cancelledreportadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = login.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await Order.destroy({ where: {}, force: true });
  });

  it('devuelve el motivo registrado al cancelar', async () => {
    const order = await createOrder();

    const response = await request(app)
      .get('/api/admin/reports/orders/cancelled')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    const row = response.body.data.find(
      (item: { orderId: string }) => item.orderId === order.id,
    );
    expect(row.cancellationReason).toBe(REASON);
  });

  it('nunca devuelve null: los pedidos sin motivo usan un placeholder', async () => {
    await createOrder({ cancellationReason: '' });

    const response = await request(app)
      .get('/api/admin/reports/orders/cancelled')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.data[0].cancellationReason).toBe(
      'Sin motivo registrado',
    );
  });

  it('excluye pedidos que no están cancelados', async () => {
    await createOrder({ currentStatus: 'Entregado', cancellationReason: '' });

    const response = await request(app)
      .get('/api/admin/reports/orders/cancelled')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(0);
    expect(response.body.totals.count).toBe(0);
  });

  it('filtra por sucursal', async () => {
    await createOrder();
    await createOrder({ branchId: OTHER_BRANCH_ID });

    const response = await request(app)
      .get(`/api/admin/reports/orders/cancelled?branchId=${OTHER_BRANCH_ID}`)
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].branchName).toBe('Otra Sucursal');
  });

  it('pagina los resultados y calcula el total', async () => {
    await createOrder();
    await createOrder();

    const response = await request(app)
      .get('/api/admin/reports/orders/cancelled?page=1&limit=1')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.pagination.total).toBe(2);
    expect(response.body.pagination.totalPages).toBe(2);
    expect(response.body.totals.revenueLost).toBe(3000);
  });

  it('exige sesión de administrador', async () => {
    const response = await request(app).get('/api/admin/reports/orders/cancelled');

    expect(response.status).toBe(401);
  });
});
