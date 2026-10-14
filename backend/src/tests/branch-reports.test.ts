import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  Category,
  Order,
  OrderDetail,
  Product,
  Role,
  User,
} from '../models/index';

const BRANCH_A = '22222222-2222-2222-2222-222222222222';
const BRANCH_B = '33333333-3333-3333-3333-333333333333';

let adminCookie: string;
let clientCookie: string;
let categoryId: string;
let productId: string;

const createOrderWith = async (
  branchId: string,
  quantity: number,
  status: string,
  overrides: { unitPrice?: number; creationDate?: Date } = {},
) => {
  const unitPrice = overrides.unitPrice ?? 1000;
  const order = await Order.create({
    userId: null,
    branchId,
    deliveryAddress: 'Test Address 123',
    currentStatus: status,
    total: quantity * unitPrice,
    discount: 0,
    paymentMethod: 'Efectivo',
    ...(overrides.creationDate ? { creationDate: overrides.creationDate } : {}),
  });

  await OrderDetail.create({
    orderId: order.id,
    productId,
    quantity,
    unitPrice,
    observations: null,
  });

  return order;
};

describe('Reportes admin de sucursales', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_A,
      name: 'Sucursal A',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });
    await Branch.create({
      id: BRANCH_B,
      name: 'Sucursal B',
      street: 'Test',
      number: '456',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const category = await Category.create({
      name: 'Pizzas Branch Report',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const product = await Product.create({
      name: 'Muzzarella',
      description: 'Test',
      price: 1000,
      imageUrl: 'http://test.com/image.png',
      stock: 100,
      isAvailable: true,
      isFeatured: false,
      categoryId,
    } as never);
    productId = product.id;

    const password = await bcrypt.hash('Password123!', 10);

    const clientRole = await Role.create({ name: 'usuario' });
    await User.create({
      first_name: 'Test',
      last_name: 'Cliente',
      email: 'branchreportclient@example.com',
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
      email: 'branchreportadmin@example.com',
      password,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A,
    });

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'branchreportclient@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'branchreportadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await OrderDetail.destroy({ where: {}, force: true });
    await Order.destroy({ where: {}, force: true });
  });

  describe('GET /api/admin/reports/branches/sales', () => {
    it('agrega pedidos y facturacion por sucursal ordenado por revenue', async () => {
      await createOrderWith(BRANCH_A, 2, 'Entregado', { unitPrice: 1000 });
      await createOrderWith(BRANCH_A, 1, 'Entregado', { unitPrice: 500 });
      await createOrderWith(BRANCH_B, 1, 'Entregado', { unitPrice: 10000 });

      const response = await request(app)
        .get('/api/admin/reports/branches/sales')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0]).toMatchObject({
        branchId: BRANCH_B,
        branchName: 'Sucursal B',
        ordersCount: 1,
        revenue: 10000,
        averageTicket: 10000,
      });
      expect(response.body.data[1]).toMatchObject({
        branchId: BRANCH_A,
        ordersCount: 2,
        revenue: 2500,
        averageTicket: 1250,
      });
      expect(response.body.totals).toMatchObject({ ordersCount: 3, revenue: 12500 });
    });

    it('excluye cancelados pero incluye otros estados no terminales', async () => {
      await createOrderWith(BRANCH_A, 5, 'Cancelado');
      await createOrderWith(BRANCH_A, 2, 'En preparación');

      const response = await request(app)
        .get('/api/admin/reports/branches/sales')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].ordersCount).toBe(1);
      expect(response.body.data[0].revenue).toBe(2000);
    });

    it('filtra por periodo dia', async () => {
      await createOrderWith(BRANCH_A, 1, 'Entregado');
      await createOrderWith(BRANCH_A, 9, 'Entregado', {
        creationDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app)
        .get('/api/admin/reports/branches/sales?period=day')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].ordersCount).toBe(1);
    });

    it('rechaza periodo invalido con 400', async () => {
      const response = await request(app)
        .get('/api/admin/reports/branches/sales?period=year')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/admin/reports/branches/products', () => {
    it('con branchId rankea solo los productos de esa sucursal', async () => {
      await createOrderWith(BRANCH_A, 4, 'Entregado');
      await createOrderWith(BRANCH_B, 40, 'Entregado');
      await createOrderWith(BRANCH_A, 7, 'Cancelado');

      const response = await request(app)
        .get(`/api/admin/reports/branches/products?branchId=${BRANCH_A}`)
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toMatchObject({
        branchId: BRANCH_A,
        branchName: 'Sucursal A',
        productId,
        unitsSold: 4,
      });
      expect(response.body.pagination.total).toBe(1);
    });

    it('sin branchId devuelve la comparativa con branchName', async () => {
      await createOrderWith(BRANCH_A, 4, 'Entregado');
      await createOrderWith(BRANCH_B, 40, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/branches/products')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      // Ordenado por unidades descendente: B primero.
      expect(response.body.data[0]).toMatchObject({
        branchId: BRANCH_B,
        branchName: 'Sucursal B',
        unitsSold: 40,
      });
      expect(response.body.data[1]).toMatchObject({
        branchId: BRANCH_A,
        branchName: 'Sucursal A',
        unitsSold: 4,
      });
    });

    it('rechaza branchId invalido y limit excesivo con 400', async () => {
      const badBranch = await request(app)
        .get('/api/admin/reports/branches/products?branchId=no-uuid')
        .set('Cookie', adminCookie);
      expect(badBranch.status).toBe(400);

      const badLimit = await request(app)
        .get('/api/admin/reports/branches/products?limit=500')
        .set('Cookie', adminCookie);
      expect(badLimit.status).toBe(400);
    });
  });

  describe('GET /api/admin/reports/branches/orders-attended', () => {
    it('solo cuenta Entregado con desglose por sucursal', async () => {
      await createOrderWith(BRANCH_A, 1, 'Entregado');
      await createOrderWith(BRANCH_A, 1, 'Entregado');
      await createOrderWith(BRANCH_A, 1, 'En camino');
      await createOrderWith(BRANCH_A, 1, 'Cancelado');
      await createOrderWith(BRANCH_B, 1, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/branches/orders-attended')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(3);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0]).toMatchObject({
        branchId: BRANCH_A,
        branchName: 'Sucursal A',
        attendedCount: 2,
      });
      expect(response.body.data[1]).toMatchObject({
        branchId: BRANCH_B,
        attendedCount: 1,
      });
    });
  });

  describe('control de acceso', () => {
    it('rechaza sin sesion con 401 en los tres endpoints', async () => {
      for (const path of [
        '/api/admin/reports/branches/sales',
        '/api/admin/reports/branches/products',
        '/api/admin/reports/branches/orders-attended',
      ]) {
        const response = await request(app).get(path);
        expect(response.status).toBe(401);
      }
    });

    it('rechaza a un usuario no administrador con 403', async () => {
      const response = await request(app)
        .get('/api/admin/reports/branches/sales')
        .set('Cookie', clientCookie);

      expect(response.status).toBe(403);
    });
  });
});
