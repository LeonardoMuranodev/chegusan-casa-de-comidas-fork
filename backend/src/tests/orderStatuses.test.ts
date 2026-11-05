import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  User,
  Role,
  Branch,
  Category,
  Product,
  OrderStatus,
  OrderStatusTransition,
  SystemSetting,
} from '../models/index';
import { invalidateOrderStatusCache } from '../services/orderStatus.service';

/**
 * Catálogo configurable de estados.
 *
 * Los tests de pedidos usan `sync({ force: true })` sin seeders, así que el
 * servicio cae en el catálogo de fallback. Acá se siembra el catálogo real en
 * la BD para ejercitar renombre, archivado/restauración e invariantes.
 */

const STATUS_SEED = [
  { name: 'Pendiente', sortOrder: 0, isInitial: true, clientCancellable: true },
  { name: 'Confirmado', sortOrder: 1, clientCancellable: true },
  { name: 'En preparación', sortOrder: 2 },
  { name: 'Listo para entregar', sortOrder: 3 },
  { name: 'Despachado', sortOrder: 4 },
  { name: 'En camino', sortOrder: 5, triggersDeliveryEta: true },
  { name: 'Entregado', sortOrder: 6, isTerminal: true, isCompleted: true },
  {
    name: 'Cancelado',
    sortOrder: 7,
    isTerminal: true,
    isCancellation: true,
    countsAsSale: false,
  },
] as const;

const TRANSITIONS: [string, string][] = [
  ['Pendiente', 'Confirmado'],
  ['Pendiente', 'Cancelado'],
  ['Confirmado', 'En preparación'],
  ['Confirmado', 'Cancelado'],
  ['En preparación', 'Listo para entregar'],
  ['En preparación', 'Cancelado'],
  ['Listo para entregar', 'Despachado'],
  ['Listo para entregar', 'Cancelado'],
  ['Despachado', 'En camino'],
  ['Despachado', 'Cancelado'],
  ['En camino', 'Entregado'],
];

describe('Catálogo de estados de pedido', () => {
  let adminCookie: string;
  let userCookie: string;
  let branchId: string;
  let productId: string;

  const seedCatalog = async () => {
    await OrderStatusTransition.destroy({ where: {} });
    await OrderStatus.destroy({ where: {} });

    const rows = await OrderStatus.bulkCreate(
      STATUS_SEED.map((status) => ({
        name: status.name,
        color: null,
        sortOrder: status.sortOrder,
        isTerminal: 'isTerminal' in status ? status.isTerminal : false,
        isCancellation: 'isCancellation' in status ? status.isCancellation : false,
        countsAsSale: 'countsAsSale' in status ? status.countsAsSale : true,
        clientCancellable:
          'clientCancellable' in status ? status.clientCancellable : false,
        isSystem: true,
        isActive: true,
        isInitial: 'isInitial' in status ? status.isInitial : false,
        isCompleted: 'isCompleted' in status ? status.isCompleted : false,
        triggersDeliveryEta:
          'triggersDeliveryEta' in status ? status.triggersDeliveryEta : false,
        isArchived: false,
        archivedAt: null,
      })),
    );
    const byName = new Map(rows.map((row) => [row.name, row.id]));
    await OrderStatusTransition.bulkCreate(
      TRANSITIONS.map(([from, to]) => ({
        fromStatusId: byName.get(from)!,
        toStatusId: byName.get(to)!,
      })),
    );

    invalidateOrderStatusCache();
    return byName;
  };

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    // El monto mínimo por defecto ($5.000) no aplica a estos tests: el foco
    // está en el catálogo de estados, no en las reglas de negocio del monto.
    await SystemSetting.create({ id: 1, minOrderAmount: 0 });

    const role = await Role.create({ name: 'usuario' });
    const adminRole = await Role.create({ name: 'administrador' });

    const branch = await Branch.create({
      name: 'Sucursal Estados',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });
    branchId = branch.id;

    const category = await Category.create({
      name: 'Pizzas',
      imageUrl: 'http://test.com/cat.png',
    });
    const product = await Product.create({
      name: 'Pizza Estados',
      description: 'Test',
      price: 1000,
      imageUrl: 'http://test.com/image.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    productId = product.id;

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Cliente',
      last_name: 'Estados',
      email: 'estados-cliente@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });
    await User.create({
      first_name: 'Admin',
      last_name: 'Estados',
      email: 'estados-admin@example.com',
      password: hashedPassword,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });

    const userLogin = await request(app).post('/api/auth/login').send({
      email: 'estados-cliente@example.com',
      password: 'Password123!',
    });
    userCookie = userLogin.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'estados-admin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await seedCatalog();
  });

  const createOrder = async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Cookie', userCookie)
      .send({
        branchId,
        paymentMethod: 'Efectivo',
        deliveryMethod: 'Retiro en Tienda',
        total: 1000,
        items: [{ productId, quantity: 1 }],
      });
    expect(response.status).toBe(201);
    return response.body.data;
  };

  const listAdmin = async () => {
    const response = await request(app)
      .get('/api/admin/order-statuses')
      .set('Cookie', adminCookie);
    expect(response.status).toBe(200);
    return response.body.data as Array<{
      id: string;
      name: string;
      isArchived: boolean;
      isInitial: boolean;
      triggersDeliveryEta: boolean;
      usage?: { orders: number; histories: number };
    }>;
  };

  const byName = async (name: string) => {
    const statuses = await listAdmin();
    const status = statuses.find((s) => s.name === name);
    expect(status).toBeDefined();
    return status!;
  };

  it('renombra un estado del sistema y cascadea pedidos e historial', async () => {
    const order = await createOrder();
    expect(order.currentStatus).toBe('Confirmado');

    const confirmado = await byName('Confirmado');
    const rename = await request(app)
      .patch(`/api/admin/order-statuses/${confirmado.id}`)
      .set('Cookie', adminCookie)
      .send({ name: 'Aceptado' });

    expect(rename.status).toBe(200);
    expect(rename.body.data.name).toBe('Aceptado');

    const detail = await request(app)
      .get(`/api/orders/${order.id}`)
      .set('Cookie', adminCookie);
    expect(detail.status).toBe(200);
    expect(detail.body.data.currentStatus).toBe('Aceptado');
    expect(
      detail.body.data.statusHistories.map((h: { status: string }) => h.status),
    ).toEqual(['Pendiente', 'Aceptado']);

    // El renombrado conserva las referencias: el uso se resuelve por el nombre
    // nuevo y un pedido nuevo sigue naciendo en el inicial y auto-confirmándose.
    expect((await byName('Aceptado')).usage?.orders).toBe(1);
    expect((await byName('Aceptado')).usage?.histories).toBe(1);

    const next = await createOrder();
    expect(next.currentStatus).toBe('Aceptado');
  });

  it('renombra el estado inicial sin romper la creación de pedidos', async () => {
    const pendiente = await byName('Pendiente');
    const rename = await request(app)
      .patch(`/api/admin/order-statuses/${pendiente.id}`)
      .set('Cookie', adminCookie)
      .send({ name: 'Recibido' });

    expect(rename.status).toBe(200);

    const order = await createOrder();
    expect(order.currentStatus).toBe('Confirmado');
    expect(
      order.statusHistories.map((h: { status: string }) => h.status),
    ).toEqual(['Recibido', 'Confirmado']);

    const publicCatalog = await request(app).get('/api/order-statuses');
    const names = (
      publicCatalog.body.data as Array<{ name: string; isArchived: boolean }>
    )
      .filter((s) => !s.isArchived)
      .map((s) => s.name);
    expect(names).toContain('Recibido');
    expect(names).not.toContain('Pendiente');
  });

  it('archiva y restaura un estado, quitándolo del flujo y de los destinos', async () => {
    const despachado = await byName('Despachado');

    const archive = await request(app)
      .delete(`/api/admin/order-statuses/${despachado.id}`)
      .set('Cookie', adminCookie);
    expect(archive.status).toBe(204);

    const afterArchive = await request(app).get('/api/order-statuses');
    const archived = (
      afterArchive.body.data as Array<{
        name: string;
        isArchived: boolean;
        transitions: string[];
      }>
    );
    expect(archived.find((s) => s.name === 'Despachado')?.isArchived).toBe(true);
    expect(
      archived.find((s) => s.name === 'Listo para entregar')?.transitions,
    ).not.toContain('Despachado');

    // La fila sigue existiendo: se puede restaurar con sus transiciones.
    const restore = await request(app)
      .post(`/api/admin/order-statuses/${despachado.id}/restore`)
      .set('Cookie', adminCookie);
    expect(restore.status).toBe(200);
    expect(restore.body.data.isArchived).toBe(false);

    const afterRestore = await request(app).get('/api/order-statuses');
    expect(
      (
        afterRestore.body.data as Array<{
          name: string;
          transitions: string[];
        }>
      ).find((s) => s.name === 'Listo para entregar')?.transitions,
    ).toContain('Despachado');
  });

  it('protege el inicial, el último completado y la última cancelación', async () => {
    const inicial = await byName('Pendiente');
    const completado = await byName('Entregado');
    const cancelacion = await byName('Cancelado');

    const attempts = await Promise.all([
      request(app)
        .delete(`/api/admin/order-statuses/${inicial.id}`)
        .set('Cookie', adminCookie),
      request(app)
        .delete(`/api/admin/order-statuses/${completado.id}`)
        .set('Cookie', adminCookie),
      request(app)
        .delete(`/api/admin/order-statuses/${cancelacion.id}`)
        .set('Cookie', adminCookie),
    ]);

    expect(attempts.map((r) => r.status)).toEqual([400, 400, 400]);
    expect(attempts.map((r) => r.body.error.code)).toEqual([
      'ORDER_STATUS_INITIAL_PROTECTED',
      'ORDER_STATUS_COMPLETED_REQUIRED',
      'ORDER_STATUS_CANCELLATION_REQUIRED',
    ]);
  });

  it('mantiene únicos los roles de inicial y de ETA, y rechaza combinaciones contradictorias', async () => {
    const confirmado = await byName('Confirmado');
    const despachado = await byName('Despachado');
    const pendiente = await byName('Pendiente');

    // Mover el rol inicial: el anterior deja de serlo automáticamente.
    const moveInitial = await request(app)
      .patch(`/api/admin/order-statuses/${confirmado.id}`)
      .set('Cookie', adminCookie)
      .send({ isInitial: true });
    expect(moveInitial.status).toBe(200);
    expect(moveInitial.body.data.isInitial).toBe(true);

    const afterInitial = await listAdmin();
    expect(afterInitial.filter((s) => s.isInitial)).toHaveLength(1);

    // Mover el rol de ETA: también es único.
    const moveEta = await request(app)
      .patch(`/api/admin/order-statuses/${despachado.id}`)
      .set('Cookie', adminCookie)
      .send({ triggersDeliveryEta: true });
    expect(moveEta.status).toBe(200);

    const afterEta = await listAdmin();
    expect(afterEta.filter((s) => s.triggersDeliveryEta)).toHaveLength(1);
    expect(afterEta.find((s) => s.name === 'En camino')?.triggersDeliveryEta).toBe(
      false,
    );

    // Un estado inicial no puede disparar el ETA: se rechaza en vez de
    // normalizar silenciosamente una combinación sin sentido.
    const contradictory = await request(app)
      .patch(`/api/admin/order-statuses/${pendiente.id}`)
      .set('Cookie', adminCookie)
      .send({ isInitial: true, triggersDeliveryEta: true });
    expect(contradictory.status).toBe(400);
    expect(contradictory.body.error.code).toBe('ORDER_STATUS_INVALID_ROLE');

    // El estado que ya no es inicial puede desactivarse (antes estaba protegido).
    await request(app)
      .patch(`/api/admin/order-statuses/${pendiente.id}/status`)
      .set('Cookie', adminCookie)
      .send({ isActive: false })
      .expect(200);
  });
});
