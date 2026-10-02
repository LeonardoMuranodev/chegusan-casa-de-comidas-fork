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

const BRANCH_ID = '11111111-1111-1111-1111-111111111111';

let adminCookie: string;
let clientCookie: string;
let categoryId: string;

/**
 * Crea un pedido con un único producto y la cantidad pedida, en el estado
 * indicado. Devuelve el id del pedido para poder cancelarlo después.
 */
const createOrderWith = async (
  productId: string,
  quantity: number,
  status: string,
  unitPrice = 1000,
) => {
  const order = await Order.create({
    userId: null,
    branchId: BRANCH_ID,
    deliveryAddress: 'Test Address 123',
    currentStatus: status,
    total: quantity * unitPrice,
    discount: 0,
    paymentMethod: 'Efectivo',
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

const names = (body: { data: Array<{ name: string }> }) =>
  body.data.map((row) => row.name);

describe('Reportes admin de productos por unidades', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const branch = await Branch.create({
      id: BRANCH_ID,
      name: 'Test Branch Report',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const category = await Category.create({
      name: 'Pizzas Report',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const password = await bcrypt.hash('Password123!', 10);

    const clientRole = await Role.create({ name: 'usuario' });
    const client = await User.create({
      first_name: 'Test',
      last_name: 'Cliente',
      email: 'reportclient@example.com',
      password,
      phone: '1234567890',
      active: true,
      roleId: clientRole.id,
      branchId: branch.id,
    });

    const adminRole = await Role.create({ name: 'administrador' });
    const admin = await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'reportadmin@example.com',
      password,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'reportclient@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'reportadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await OrderDetail.destroy({ where: {}, force: true });
    await Order.destroy({ where: {}, force: true });
    await Product.destroy({ where: {}, force: true });
  });

  const createProduct = (name: string, overrides: Partial<Product> = {}) =>
    Product.create({
      name,
      description: 'Test',
      price: 1000,
      imageUrl: 'http://test.com/image.png',
      stock: 100,
      isAvailable: true,
      isFeatured: false,
      categoryId,
      ...overrides,
    } as never);

  describe('GET /api/admin/reports/products-by-units/best-selling', () => {
    it('ordena por unidades vendidas y no por facturacion', async () => {
      // Caro con una unidad vs barato con diez: por unidades el barato
      // va primero, por facturacion el caro.
      const caro = await createProduct('Caro', { price: 100000 });
      const barato = await createProduct('Barato', { price: 100 });

      await createOrderWith(caro.id, 1, 'Entregado', 100000);
      await createOrderWith(barato.id, 10, 'Entregado', 100);

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Barato', 'Caro']);
      expect(response.body.data[0].unitsSold).toBe(10);
      expect(response.body.data[1].unitsSold).toBe(1);
    });

    it('excluye las unidades de pedidos cancelados', async () => {
      const producto = await createProduct('ConCancelado');

      await createOrderWith(producto.id, 3, 'Entregado');
      const cancelado = await createOrderWith(producto.id, 99, 'Cancelado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data[0].unitsSold).toBe(3);

      // El pedido cancelado sigue existiendo: lo que se excluye son sus
      // unidades, no el pedido.
      expect(await Order.findByPk(cancelado.id)).not.toBeNull();
    });

    it('incluye productos nunca vendidos con 0 unidades', async () => {
      await createProduct('SinVentas');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].unitsSold).toBe(0);
      expect(response.body.pagination.total).toBe(1);
    });

    it('devuelve data vacia y total 0 cuando no hay productos', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(0);
    });

    it('incluye productos con borrado logico marcados como isDeleted', async () => {
      const dadoDeBaja = await createProduct('DadoDeBaja');
      await createOrderWith(dadoDeBaja.id, 2, 'Entregado');
      await dadoDeBaja.destroy();

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].isDeleted).toBe(true);
      // Soft delete no borra el historial de ventas.
      expect(response.body.data[0].unitsSold).toBe(2);
    });
  });

  describe('GET /api/admin/reports/products-by-units/least-selling', () => {
    it('ordena ascendente y pone los ceros primero', async () => {
      const mucho = await createProduct('Mucho');
      const poco = await createProduct('Poco');
      const nada = await createProduct('Nada');

      await createOrderWith(mucho.id, 50, 'Entregado');
      await createOrderWith(poco.id, 1, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Nada', 'Poco', 'Mucho']);
      expect(response.body.data[0].unitsSold).toBe(0);
    });

    it('coloca primero un producto cuya unica venta fue cancelada', async () => {
      const soloCancelado = await createProduct('SoloCancelado');
      const vendido = await createProduct('Vendido');

      await createOrderWith(soloCancelado.id, 5, 'Cancelado');
      await createOrderWith(vendido.id, 1, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['SoloCancelado', 'Vendido']);
      expect(response.body.data[0].unitsSold).toBe(0);
    });

    it('es el ranking inverso del de mas vendidos', async () => {
      const a = await createProduct('A');
      const b = await createProduct('B');
      const c = await createProduct('C');

      await createOrderWith(a.id, 7, 'Entregado');
      await createOrderWith(b.id, 2, 'Entregado');
      await createOrderWith(c.id, 40, 'Entregado');

      const best = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);
      const least = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(names(best.body)).toEqual(['C', 'A', 'B']);
      expect(names(least.body)).toEqual(['B', 'A', 'C']);
    });
  });

  describe('paginacion', () => {
    beforeEach(async () => {
      // Nombres numericos para que el desempate por nombre sea predecible.
      for (const [index, units] of [30, 10, 20].entries()) {
        const producto = await createProduct(`Prod ${index + 1}`);
        await createOrderWith(producto.id, units, 'Entregado');
      }
    });

    it('pagina con limit y offset sin repetir ni omitir filas', async () => {
      const page1 = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=2&page=1')
        .set('Cookie', adminCookie);
      const page2 = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=2&page=2')
        .set('Cookie', adminCookie);

      expect(page1.status).toBe(200);
      expect(page1.body.data.map((r: { unitsSold: number }) => r.unitsSold)).toEqual([30, 20]);
      expect(page2.body.data.map((r: { unitsSold: number }) => r.unitsSold)).toEqual([10]);
      expect(page1.body.pagination).toMatchObject({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
    });

    it('devuelve pagina vacia al pedir una pagina mas alla del total', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=2&page=9')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(3);
    });

    it('rechaza limit por encima del maximo', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=500')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(400);
    });

    it('aplica el mismo criterio en ambos reportes', async () => {
      const best = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);
      const least = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(best.body.pagination.total).toBe(least.body.pagination.total);
    });
  });

  describe('control de acceso', () => {
    it('rechaza sin sesion con 401', async () => {
      const response = await request(app).get(
        '/api/admin/reports/products-by-units/best-selling',
      );

      expect(response.status).toBe(401);
    });

    it('rechaza a un usuario no administrador con 403', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', clientCookie);

      expect(response.status).toBe(403);
    });

    it('rechaza a un usuario no administrador en el reporte de menos vendidos', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', clientCookie);

      expect(response.status).toBe(403);
    });
  });
});
