import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Category, Product, Order } from '../models/index';
import bcrypt from 'bcryptjs';
import {
  ORDER_STATUSES,
  ORDER_STATUS_TRANSITIONS,
  type OrderStatus,
} from '../schemas/order.schema';
import { createOrder as createOrderService } from '../services/order.service';
import { createTestSettings } from './testSettings';

/** Motivo válido (>= 15 caracteres) reutilizado por las cancelaciones de prueba. */
const CANCEL_REASON = 'Motivo de cancelación de prueba';

describe('Order Controller Tests', () => {
  let userCookie: string;
  let adminCookie: string;
  let testUserId: string;
  let testBranchId: string;
  let testProductId: string;
  let otherUserId: string;
  let otherCookie: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await createTestSettings();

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
      stock: 100,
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

    // Segundo cliente, para probar que no se puede cancelar el pedido de otro.
    const otherUser = await User.create({
      first_name: 'Otro',
      last_name: 'User',
      email: 'orderother@example.com',
      password: hashedPassword,
      phone: '1234567899',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });
    otherUserId = otherUser.id;

    const otherLoginRes = await request(app).post('/api/auth/login').send({
      email: 'orderother@example.com',
      password: 'Password123!'
    });
    otherCookie = otherLoginRes.headers['set-cookie'][0];

    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'orderadmin@example.com',
      password: hashedPassword,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });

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
              quantity: 1
            }
          ]
        });

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.currentStatus).toBe('Confirmado');
    });

    it('guarda la observación del pedido', async () => {
      const observations = 'Entregar en portería, tocar timbre 3B';
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          observations,
          items: [{ productId: testProductId, quantity: 5 }]
        });

      expect(response.status).toBe(201);
      expect(response.body.data.observations).toBe(observations);
    });

    it('rechaza observaciones de más de 250 caracteres', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          observations: 'a'.repeat(251),
          items: [{ productId: testProductId, quantity: 5 }]
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('deja las observaciones en null cuando no se envían', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          items: [{ productId: testProductId, quantity: 5 }]
        });

      expect(response.status).toBe(201);
      expect(response.body.data.observations).toBeNull();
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
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('el servicio rechaza un pedido sin productos aunque no pase por el schema', async () => {
      await expect(createOrderService({ items: [] })).rejects.toMatchObject({
        code: 'ORDER_ITEMS_REQUIRED',
        statusCode: 400,
      });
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

    const setStatus = (id: string, status: string, reason = CANCEL_REASON) =>
      request(app)
        .patch(`/api/admin/orders/${id}/status`)
        .set('Cookie', adminCookie)
        .send({ status, reason });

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

    // Matriz completa de combinaciones inválidas. El servicio valida contra
    // ORDER_STATUS_TRANSITIONS, asi que derivar esta lista de esa misma tabla
    // daria un test tautológico que siempre pasa: se escribe a mano para que una
    // transición agregada sin querer en el esquema la delate.
    const REJECTED: [OrderStatus, OrderStatus][] = [
      // Saltos hacia adelante.
      ['Pendiente', 'En preparación'],
      ['Pendiente', 'Listo para entregar'],
      ['Pendiente', 'Despachado'],
      ['Pendiente', 'En camino'],
      ['Pendiente', 'Entregado'],
      ['Confirmado', 'Listo para entregar'],
      ['Confirmado', 'Despachado'],
      ['Confirmado', 'En camino'],
      ['Confirmado', 'Entregado'],
      ['En preparación', 'Despachado'],
      ['En preparación', 'En camino'],
      ['En preparación', 'Entregado'],
      ['Listo para entregar', 'En camino'],
      ['Listo para entregar', 'Entregado'],
      ['Despachado', 'Entregado'],
      // Retrocesos.
      ['Confirmado', 'Pendiente'],
      ['En preparación', 'Pendiente'],
      ['En preparación', 'Confirmado'],
      ['Listo para entregar', 'Pendiente'],
      ['Listo para entregar', 'Confirmado'],
      ['Listo para entregar', 'En preparación'],
      ['Despachado', 'Pendiente'],
      ['Despachado', 'Confirmado'],
      ['Despachado', 'En preparación'],
      ['Despachado', 'Listo para entregar'],
      ['En camino', 'Pendiente'],
      ['En camino', 'Confirmado'],
      ['En camino', 'En preparación'],
      ['En camino', 'Listo para entregar'],
      ['En camino', 'Despachado'],
      // Estados terminales.
      ['Entregado', 'Pendiente'],
      ['Entregado', 'Confirmado'],
      ['Entregado', 'En preparación'],
      ['Entregado', 'Listo para entregar'],
      ['Entregado', 'Despachado'],
      ['Entregado', 'En camino'],
      ['Entregado', 'Cancelado'],
      ['Cancelado', 'Pendiente'],
      ['Cancelado', 'Confirmado'],
      ['Cancelado', 'En preparación'],
      ['Cancelado', 'Listo para entregar'],
      ['Cancelado', 'Despachado'],
      ['Cancelado', 'En camino'],
      ['Cancelado', 'Entregado'],
    ];

    // Cardinalidad esperada: 6 avances en cadena + 5 cancelaciones. Si el esquema
    // gana o pierde un borde, esta cuenta lo marca.
    const EXPECTED_EDGES = 11;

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

    it('debe guardar el motivo de cancelación', async () => {
      const order = await makeOrder('Confirmado');

      const response = await setStatus(order.id, 'Cancelado', CANCEL_REASON);

      expect(response.status).toBe(200);
      expect(response.body.data.cancellationReason).toBe(CANCEL_REASON);
    });

    it('debe aceptar un motivo de exactamente 15 caracteres', async () => {
      const order = await makeOrder('Confirmado');

      const response = await setStatus(order.id, 'Cancelado', '123456789012345');

      expect(response.status).toBe(200);
      expect(response.body.data.cancellationReason).toBe('123456789012345');
    });

    it('debe aceptar un motivo de exactamente 250 caracteres', async () => {
      const order = await makeOrder('Confirmado');
      const reason = 'a'.repeat(250);

      const response = await setStatus(order.id, 'Cancelado', reason);

      expect(response.status).toBe(200);
      expect(response.body.data.cancellationReason).toBe(reason);
    });

    it('debe rechazar cancelar sin motivo', async () => {
      const order = await makeOrder('Confirmado');

      const response = await setStatus(order.id, 'Cancelado', '');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('reason');
    });

    it('debe rechazar un motivo de 14 caracteres', async () => {
      const order = await makeOrder('Confirmado');

      const response = await setStatus(order.id, 'Cancelado', '12345678901234');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('reason');
    });

    it('debe rechazar un motivo de 251 caracteres', async () => {
      const order = await makeOrder('Confirmado');

      const response = await setStatus(order.id, 'Cancelado', 'a'.repeat(251));

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('reason');
    });

    it.each(REJECTED)('debe rechazar pasar de %s a %s', async (from, to) => {
      const order = await makeOrder(from);

      const response = await setStatus(order.id, to);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('ORDER_INVALID_TRANSITION');
    });

    it('debe exponer exactamente los bordes esperados en la máquina de estados', () => {
      const edges = Object.values(ORDER_STATUS_TRANSITIONS).reduce(
        (total, targets) => total + targets.length,
        0,
      );

      expect(edges).toBe(EXPECTED_EDGES);
      // Los 8 estados del catalogo tienen que estar mapeados: una clave faltante
      // haria que la transicion desde ese estado fallara en runtime.
      expect(Object.keys(ORDER_STATUS_TRANSITIONS)).toHaveLength(
        ORDER_STATUSES.length,
      );
    });

    it.each(ORDER_STATUSES)(
      'debe rechazar dejar el estado en %s sin cambiarlo',
      async (status) => {
        const order = await makeOrder(status);

        const response = await setStatus(order.id, status);

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('ORDER_INVALID_TRANSITION');
      },
    );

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
      // makeOrder no escribe historial, asi que un unico setStatus dejaba el array
      // con un solo elemento y la asercion de orden no podia fallar. Se avanza la
      // cadena entera para que el orden sea observable.
      const order = await makeOrder('Pendiente');

      const chain: OrderStatus[] = [
        'Confirmado',
        'En preparación',
        'Listo para entregar',
        'Despachado',
        'En camino',
        'Entregado',
      ];
      for (const next of chain) {
        const response = await setStatus(order.id, next);
        expect(response.status).toBe(200);
      }

      const response = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Cookie', adminCookie);

      const histories = response.body.data.statusHistories as {
        status: string;
        dateTime: string;
      }[];
      expect(histories).toHaveLength(chain.length);

      // El orden tiene que ser el de la cadena, no solo growing: un ORDER BY
      // invertido pasaria el chequeo de tiempos.
      expect(histories.map((h) => h.status)).toEqual(chain);

      const times = histories.map((h) => new Date(h.dateTime).getTime());
      expect(times).toEqual([...times].sort((a: number, b: number) => a - b));
    });

    it('debe devolver el historial de un pedido recién creado con Pendiente primero', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          items: [{ productId: testProductId, quantity: 1 }],
        });

      expect(response.status).toBe(201);

      const statuses: string[] = response.body.data.statusHistories.map(
        (h: { status: string }) => h.status,
      );
      expect(statuses).toEqual(['Pendiente', 'Confirmado']);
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

  describe('PATCH /api/orders/:id/cancel (cancelacion por el cliente)', () => {
    const makeOrder = async (currentStatus: OrderStatus, userId = testUserId) =>
      Order.create({
        userId,
        branchId: testBranchId,
        currentStatus,
        total: 1000,
        discount: 0,
        paymentMethod: 'Efectivo',
        creationDate: new Date(),
      });

    const cancel = (id: string, cookie = userCookie, reason = CANCEL_REASON) =>
      request(app)
        .patch(`/api/orders/${id}/cancel`)
        .set('Cookie', cookie)
        .send({ reason });

    it('debe permitir al cliente cancelar su propio pedido Pendiente', async () => {
      const order = await makeOrder('Pendiente');

      const response = await cancel(order.id);

      expect(response.status).toBe(200);
      expect(response.body.data.currentStatus).toBe('Cancelado');
    });

    it('debe permitir al cliente cancelar su propio pedido Confirmado', async () => {
      const order = await makeOrder('Confirmado');

      const response = await cancel(order.id);

      expect(response.status).toBe(200);
      expect(response.body.data.currentStatus).toBe('Cancelado');
    });

    it('debe guardar el motivo indicado por el cliente', async () => {
      const order = await makeOrder('Pendiente');

      const response = await cancel(order.id, userCookie, CANCEL_REASON);

      expect(response.status).toBe(200);
      expect(response.body.data.cancellationReason).toBe(CANCEL_REASON);
    });

    it('debe rechazar la cancelación sin motivo', async () => {
      const order = await makeOrder('Pendiente');

      const response = await cancel(order.id, userCookie, '');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('reason');
    });

    it('debe rechazar un motivo de 14 caracteres', async () => {
      const order = await makeOrder('Pendiente');

      const response = await cancel(order.id, userCookie, '12345678901234');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('reason');
    });

    it('debe registrar la cancelacion en el historial', async () => {
      const order = await makeOrder('Confirmado');

      const response = await cancel(order.id);

      const statuses = response.body.data.statusHistories.map(
        (h: { status: string }) => h.status,
      );
      expect(statuses).toContain('Cancelado');
    });

    // Estados en los que el cliente ya NO puede cancelar (incluye el terminal).
    const NOT_CANCELLABLE_BY_CLIENT: OrderStatus[] = [
      'En preparación',
      'Listo para entregar',
      'Despachado',
      'En camino',
      'Entregado',
      'Cancelado',
    ];

    it.each(NOT_CANCELLABLE_BY_CLIENT)(
      'debe rechazar cancelar desde %s',
      async (from) => {
        const order = await makeOrder(from);

        const response = await cancel(order.id);

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('ORDER_NOT_CANCELLABLE');

        // El pedido no cambia de estado.
        const detail = await request(app)
          .get(`/api/orders/${order.id}`)
          .set('Cookie', adminCookie);
        expect(detail.body.data.currentStatus).toBe(from);
      },
    );

    it('debe rechazar cancelar un pedido de otro usuario', async () => {
      const order = await makeOrder('Confirmado', otherUserId);

      const response = await cancel(order.id);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('debe permitir al dueno cancelar aunque exista otro usuario', async () => {
      // Control del test anterior: con la cookie del dueno la operacion si procede.
      const order = await makeOrder('Confirmado', otherUserId);

      const response = await cancel(order.id, otherCookie);

      expect(response.status).toBe(200);
      expect(response.body.data.currentStatus).toBe('Cancelado');
    });

    it('debe devolver 401 sin sesion', async () => {
      const order = await makeOrder('Confirmado');

      const response = await request(app).patch(`/api/orders/${order.id}/cancel`);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('debe devolver 404 si el pedido no existe', async () => {
      const response = await cancel('11111111-1111-1111-1111-111111111111');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('debe devolver 400 si el id no es un UUID', async () => {
      const response = await cancel('abc');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('debe rechazar una segunda cancelacion del mismo pedido', async () => {
      const order = await makeOrder('Confirmado');

      const first = await cancel(order.id);
      const second = await cancel(order.id);

      expect(first.status).toBe(200);
      expect(second.status).toBe(400);
      expect(second.body.error.code).toBe('ORDER_NOT_CANCELLABLE');
    });

    it('debe restituir el stock exactamente una vez al cancelar', async () => {
      const category = await Category.create({
        name: 'Bebidas cancel',
        imageUrl: 'http://test.com/cat.png',
      });
      const product = await Product.create({
        name: 'Producto stock cancel',
        description: 'Test',
        price: 500,
        imageUrl: 'http://test.com/p.png',
        stock: 5,
        isAvailable: true,
        categoryId: category.id,
      });

      const created = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          items: [{ productId: product.id, quantity: 2 }],
        });
      expect(created.status).toBe(201);

      // La creacion reserva 2 unidades.
      const afterCreate = await Product.findByPk(product.id, { attributes: ['stock'] });
      expect(afterCreate?.stock).toBe(3);

      const cancelled = await cancel(created.body.data.id);
      expect(cancelled.status).toBe(200);

      // La cancelacion devuelve las 2 unidades.
      const afterCancel = await Product.findByPk(product.id, { attributes: ['stock'] });
      expect(afterCancel?.stock).toBe(5);

      // Una segunda cancelacion no debe volver a sumar stock.
      const second = await cancel(created.body.data.id);
      expect(second.status).toBe(400);

      const afterSecond = await Product.findByPk(product.id, { attributes: ['stock'] });
      expect(afterSecond?.stock).toBe(5);
    });
  });
});
