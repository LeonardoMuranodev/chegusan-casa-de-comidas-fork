import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Category, Product, Order } from '../models/index';
import bcrypt from 'bcryptjs';
import type { OrderStatus } from '../schemas/order.schema';

describe('Order Controller Tests', () => {
  let userCookie: string;
  let adminCookie: string;
  let testUserId: string;
  let testAdminId: string;
  let testBranchId: string;
  let testProductId: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const role = await Role.create({ name: 'usuario' });
    const branch = await Branch.create({ 
      name: 'Test Branch Order', 
      street: 'Test', 
      number: '123',
      city: 'Test City',
      phone: '1234567890', 
      imageUrl: 'http://test.com/image.png', 
      isActive: true 
    });
    testBranchId = branch.id;

    const category = await Category.create({ name: 'Pizzas', imageUrl: 'http://test.com/cat.png' });
    const product = await Product.create({ 
      name: 'Pizza Test', 
      description: 'Test', 
      price: 1000, 
      imageUrl: 'http://test.com/image.png', 
      isAvailable: true, 
      categoryId: category.id 
    });
    testProductId = product.id;

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const user = await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'orderuser@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });
    testUserId = user.id;

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'orderuser@example.com',
      password: 'Password123!'
    });
    userCookie = loginRes.headers['set-cookie'][0];

    const adminRole = await Role.create({ name: 'administrador' });
    const admin = await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'orderadmin@example.com',
      password: hashedPassword,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });
    testAdminId = admin.id;

    const adminLoginRes = await request(app).post('/api/auth/login').send({
      email: 'orderadmin@example.com',
      password: 'Password123!'
    });
    adminCookie = adminLoginRes.headers['set-cookie'][0];
  });

  describe('POST /api/orders', () => {
    it('should create an order successfully', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          deliveryMethod: 'Retiro en Tienda',
          total: 1000,
          items: [
            {
              productId: testProductId,
              quantity: 1,
              observations: 'Sin cebolla'
            }
          ]
        });

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.currentStatus).toBe('Confirmado');
    });

    it('should fail if details are missing', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          deliveryMethod: 'Retiro en Tienda',
          total: 1000,
          items: []
        });

      expect(response.status).toBe(400);
    });
  });

  describe('PATCH /api/admin/orders/:id/status', () => {
    const makeOrder = async (currentStatus: OrderStatus) =>
      Order.create({
        userId: testUserId,
        branchId: testBranchId,
        currentStatus,
        total: 1000,
        discount: 0,
        paymentMethod: 'Efectivo',
        creationDate: new Date(),
      });

    const setStatus = (id: string, status: string) =>
      request(app)
        .patch(`/api/admin/orders/${id}/status`)
        .set('Cookie', adminCookie)
        .send({ status });

    const ADVANCES: [OrderStatus, OrderStatus][] = [
      ['Pendiente', 'Confirmado'],
      ['Confirmado', 'En preparación'],
      ['En preparación', 'Listo para entregar'],
      ['Listo para entregar', 'Despachado'],
      ['Despachado', 'En camino'],
      ['En camino', 'Entregado'],
    ];

    const CANCELLABLE: OrderStatus[] = [
      'Pendiente',
      'Confirmado',
      'En preparación',
      'Listo para entregar',
      'Despachado',
    ];

    const REJECTED: [OrderStatus, OrderStatus][] = [
      ['Confirmado', 'Entregado'],
      ['Pendiente', 'En preparación'],
      ['Listo para entregar', 'En camino'],
      ['En camino', 'Despachado'],
      ['En preparación', 'Confirmado'],
      ['Entregado', 'Cancelado'],
      ['Cancelado', 'Confirmado'],
      ['En camino', 'Cancelado'],
    ];

    it.each(ADVANCES)('debe permitir avanzar de %s a %s', async (from, to) => {
      const order = await makeOrder(from);

      const response = await setStatus(order.id, to);

      expect(response.status).toBe(200);
      expect(response.body.data.currentStatus).toBe(to);
      expect(response.body.data.statusHistories).toHaveLength(1);
      expect(response.body.data.statusHistories[0].status).toBe(to);
    });

    it.each(CANCELLABLE)('debe permitir cancelar desde %s', async (from) => {
      const order = await makeOrder(from);

      const response = await setStatus(order.id, 'Cancelado');

      expect(response.status).toBe(200);
      expect(response.body.data.currentStatus).toBe('Cancelado');
    });

    it.each(REJECTED)('debe rechazar pasar de %s a %s', async (from, to) => {
      const order = await makeOrder(from);

      const response = await setStatus(order.id, to);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('ORDER_INVALID_TRANSITION');
    });

    it('debe rechazar aplicar dos veces la misma transición', async () => {
      const order = await makeOrder('Confirmado');

      const first = await setStatus(order.id, 'En preparación');
      const second = await setStatus(order.id, 'En preparación');

      expect(first.status).toBe(200);
      expect(second.status).toBe(400);
      expect(second.body.error.code).toBe('ORDER_INVALID_TRANSITION');
    });

    it('debe rechazar un estado fuera del catálogo', async () => {
      const order = await makeOrder('Confirmado');

      const response = await setStatus(order.id, 'Volando');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('status');
    });

    it('debe rechazar un cuerpo sin status', async () => {
      const order = await makeOrder('Confirmado');

      const response = await request(app)
        .patch(`/api/admin/orders/${order.id}/status`)
        .set('Cookie', adminCookie)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('debe devolver 404 si el pedido no existe', async () => {
      const response = await setStatus('11111111-1111-1111-1111-111111111111', 'Confirmado');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('debe devolver 400 si el id no es un UUID', async () => {
      const response = await setStatus('abc', 'Confirmado');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('debe devolver 403 para un cliente autenticado', async () => {
      const order = await makeOrder('Confirmado');

      const response = await request(app)
        .patch(`/api/admin/orders/${order.id}/status`)
        .set('Cookie', userCookie)
        .send({ status: 'En preparación' });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('debe devolver 401 sin sesión', async () => {
      const order = await makeOrder('Confirmado');

      const response = await request(app)
        .patch(`/api/admin/orders/${order.id}/status`)
        .send({ status: 'En preparación' });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('debe permitir a un administrador ver cualquier pedido', async () => {
      const order = await makeOrder('Despachado');

      const response = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data.currentStatus).toBe('Despachado');
    });

    it('debe filtrar pedidos por los estados nuevos', async () => {
      const despachado = await makeOrder('Despachado');
      await makeOrder('Entregado');

      const response = await request(app)
        .get('/api/orders')
        .query({ status: 'Despachado' })
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      // El suite no limpia los pedidos que crea, asi que no se puede afirmar el largo
      // exacto: se verifica que el filtro no deja pasar otros estados y que el pedido
      // propio este entre los resultados.
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(
        response.body.data.every(
          (o: { currentStatus: string }) => o.currentStatus === 'Despachado',
        ),
      ).toBe(true);
      expect(response.body.data.map((o: { id: string }) => o.id)).toContain(despachado.id);
    });

    it('debe filtrar pedidos cancelados', async () => {
      const cancelado = await makeOrder('Cancelado');
      await makeOrder('Entregado');

      const response = await request(app)
        .get('/api/orders')
        .query({ status: 'Cancelado' })
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(
        response.body.data.every(
          (o: { currentStatus: string }) => o.currentStatus === 'Cancelado',
        ),
      ).toBe(true);
      expect(response.body.data.map((o: { id: string }) => o.id)).toContain(cancelado.id);
    });

    it('debe devolver el historial ordenado cronológicamente', async () => {
      const order = await makeOrder('En camino');

      await setStatus(order.id, 'Entregado');

      const response = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Cookie', adminCookie);

      const times = response.body.data.statusHistories.map(
        (h: { dateTime: string }) => new Date(h.dateTime).getTime(),
      );
      expect(times).toEqual([...times].sort((a: number, b: number) => a - b));
    });

    it('debe registrar el Confirmado de un pedido nuevo sin desplazamiento sintético', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          items: [{ productId: testProductId, quantity: 1 }],
        });

      expect(response.status).toBe(201);

      const order = response.body.data;
      const creation = new Date(order.creationDate).getTime();
      const confirmado = order.statusHistories.find(
        (h: { status: string }) => h.status === 'Confirmado',
      );

      expect(confirmado).toBeDefined();
      expect(Math.abs(new Date(confirmado.dateTime).getTime() - creation)).toBeLessThan(1000);
    });

    it('debe ordenar Pendiente antes que Confirmado en un pedido nuevo', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          items: [{ productId: testProductId, quantity: 1 }],
        });

      expect(response.status).toBe(201);

      // Regresion: ambas filas comparten el mismo instante, asi que el orden relativo
      // queda indefinido en Postgres y la duracion entre ellas sale 0 o negativa.
      const statuses: string[] = response.body.data.statusHistories.map(
        (h: { status: string }) => h.status,
      );
      expect(statuses).toEqual(['Pendiente', 'Confirmado']);

      const times: number[] = response.body.data.statusHistories.map(
        (h: { dateTime: string }) => new Date(h.dateTime).getTime(),
      );
      expect(times[1]).toBeGreaterThan(times[0]);
    });

    it('debe rechazar la segunda transicion concurrente al mismo destino', async () => {
      const order = await makeOrder('Confirmado');

      // Mismo destino a proposito: con destinos distintos ambos tendrian exito, porque
      // 'En preparacion' y 'Cancelado' son validos tanto desde 'Confirmado' como desde
      // 'En preparacion', y el test no probaria nada. Con el mismo destino, el
      // perdedor relee el estado ya actualizado y debe recibir 400.
      const [first, second] = await Promise.all([
        setStatus(order.id, 'En preparación'),
        setStatus(order.id, 'En preparación'),
      ]);

      const statuses = [first.status, second.status].sort();
      expect(statuses).toEqual([200, 400]);

      const rejected = first.status === 400 ? first : second;
      expect(rejected.body.error.code).toBe('ORDER_INVALID_TRANSITION');

      const detail = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Cookie', adminCookie);
      expect(detail.body.data.statusHistories).toHaveLength(1);
    });
  });
});
