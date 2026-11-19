import { describe, it, expect, beforeAll } from 'vitest';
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

const BRANCH_ID = '66666666-6666-6666-6666-666666666666';
const OTHER_BRANCH_ID = '77777777-7777-7777-7777-777777777777';

const now = new Date();
const currentMonth = () =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const daysInCurrentMonth = () =>
  new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
const currentMonthDate = (day: number, hour: number) =>
  new Date(now.getFullYear(), now.getMonth(), day, hour, 0, 0, 0);
const previousMonthDate = (day: number, hour: number) =>
  new Date(now.getFullYear(), now.getMonth() - 1, day, hour, 0, 0, 0);
const daysAgo = (days: number) =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

let adminCookie: string;
let customerAId: string;
let customerBId: string;

const backdateUser = async (userId: string, days: number) => {
  await sequelize.query(
    'UPDATE usuarios SET "createdAt" = :date WHERE id = :id',
    { replacements: { date: daysAgo(days), id: userId } },
  );
};

const createOrder = async (options: {
  userId: string | null;
  total: number;
  status?: string;
  creationDate: Date;
}) => {
  const order = await Order.create({
    userId: options.userId,
    branchId: BRANCH_ID,
    currentStatus: options.status ?? 'Entregado',
    total: options.total,
    creationDate: options.creationDate,
  });
  return order;
};

const addDetail = async (
  orderId: string,
  productId: string,
  quantity: number,
  unitPrice = 100,
) => {
  await OrderDetail.create({ orderId, productId, quantity, unitPrice });
};

describe('Reportes admin de clientes', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Clientes',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });
    await Branch.create({
      id: OTHER_BRANCH_ID,
      name: 'Sucursal Otra',
      street: 'Test',
      number: '456',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const customerRole = await Role.create({ name: 'usuario' });
    const adminRole = await Role.create({ name: 'administrador' });
    const password = await bcrypt.hash('Password123!', 10);

    const createUser = async (
      firstName: string,
      lastName: string,
      email: string,
      roleId: string,
      branchId: string = BRANCH_ID,
    ) =>
      User.create({
        first_name: firstName,
        last_name: lastName,
        email,
        password,
        phone: '1234567890',
        isActive: true,
        roleId,
        branchId,
      });

    const customerA = await createUser(
      'Ana',
      'Activa',
      'clientesa@example.com',
      customerRole.id,
    );
    const customerB = await createUser(
      'Beto',
      'Nuevo',
      'clientesb@example.com',
      customerRole.id,
    );
    const inactiveHistory = await createUser(
      'Inés',
      'Historial',
      'clientesinactivehistory@example.com',
      customerRole.id,
    );
    const inactiveNever = await createUser(
      'Nora',
      'Nunca',
      'clientesinactivenever@example.com',
      customerRole.id,
    );
    const recentNever = await createUser(
      'Rita',
      'Reciente',
      'clientesrecentnever@example.com',
      customerRole.id,
    );
    const otherBranchNever = await createUser(
      'Olga',
      'Otra',
      'clientesotherbranch@example.com',
      customerRole.id,
      OTHER_BRANCH_ID,
    );
    await createUser(
      'Adán',
      'Admin',
      'clientesadmin@example.com',
      adminRole.id,
    );

    customerAId = customerA.id;
    customerBId = customerB.id;

    await backdateUser(inactiveHistory.id, 60);
    await backdateUser(inactiveNever.id, 60);
    await backdateUser(recentNever.id, 5);
    await backdateUser(otherBranchNever.id, 60);

    const pizzaCategory = await Category.create({
      name: 'Pizzas',
      imageUrl: 'http://test.com/pizzas.png',
      isActive: true,
    });
    const empanadaCategory = await Category.create({
      name: 'Empanadas',
      imageUrl: 'http://test.com/empanadas.png',
      isActive: true,
    });
    const pizza = await Product.create({
      categoryId: pizzaCategory.id,
      name: 'Pizza Muzza',
      price: 100,
      imageUrl: 'http://test.com/pizza.png',
      stock: 100,
      prepTimeMinutes: 10,
      isAvailable: true,
    });
    const empanada = await Product.create({
      categoryId: empanadaCategory.id,
      name: 'Empanada',
      price: 100,
      imageUrl: 'http://test.com/empanada.png',
      stock: 100,
      prepTimeMinutes: 10,
      isAvailable: true,
    });

    const aOrderOne = await createOrder({
      userId: customerA.id,
      total: 500,
      creationDate: currentMonthDate(1, 12),
    });
    await addDetail(aOrderOne.id, pizza.id, 3);
    await addDetail(aOrderOne.id, empanada.id, 1);

    const aOrderTwo = await createOrder({
      userId: customerA.id,
      total: 700,
      creationDate: currentMonthDate(2, 20),
    });
    await addDetail(aOrderTwo.id, pizza.id, 2);
    await addDetail(aOrderTwo.id, empanada.id, 3);

    const aPreviousOrder = await createOrder({
      userId: customerA.id,
      total: 300,
      creationDate: previousMonthDate(15, 13),
    });
    await addDetail(aPreviousOrder.id, pizza.id, 1);

    const bOrder = await createOrder({
      userId: customerB.id,
      total: 300,
      creationDate: currentMonthDate(3, 21),
    });
    await addDetail(bOrder.id, pizza.id, 1);

    const canceledOrder = await createOrder({
      userId: customerA.id,
      total: 900,
      status: 'Cancelado',
      creationDate: currentMonthDate(4, 12),
    });
    await addDetail(canceledOrder.id, empanada.id, 5);

    const guestOrder = await createOrder({
      userId: null,
      total: 900,
      creationDate: currentMonthDate(5, 12),
    });
    await addDetail(guestOrder.id, empanada.id, 5);

    const adminOrder = await createOrder({
      userId: (
        await User.findOne({ where: { email: 'clientesadmin@example.com' } })
      )!.id,
      total: 900,
      creationDate: currentMonthDate(6, 12),
    });
    await addDetail(adminOrder.id, empanada.id, 5);

    const inactiveHistoryOrder = await createOrder({
      userId: inactiveHistory.id,
      total: 100,
      creationDate: daysAgo(45),
    });
    await addDetail(inactiveHistoryOrder.id, pizza.id, 1);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'clientesadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  it('expone métricas generales del período y nuevos vs. recurrentes', async () => {
    const response = await request(app)
      .get(
        `/api/admin/reports/customers/overview?period=month&month=${currentMonth()}`,
      )
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.scope).toMatchObject({
      ordersCount: 3,
      customersCount: 2,
      revenue: 1500,
    });
    expect(response.body.ticket).toEqual({
      averagePerOrder: 500,
      averagePerCustomer: 750,
    });
    expect(response.body.frequency.ordersPerCustomer).toBe(1.5);
    expect(response.body.frequency.weeklyRate).toBe(
      Math.round((1.5 * 7 * 100) / daysInCurrentMonth()) / 100,
    );
    expect(response.body.frequency.monthlyRate).toBe(
      Math.round((1.5 * 30 * 100) / daysInCurrentMonth()) / 100,
    );
    expect(response.body.frequency.distribution).toEqual([
      expect.objectContaining({ label: '1 pedido', customers: 1 }),
      expect.objectContaining({ label: '2 a 3 pedidos', customers: 1 }),
      expect.objectContaining({ label: '4 a 6 pedidos', customers: 0 }),
      expect.objectContaining({ label: '7 o más', customers: 0 }),
    ]);
    expect(response.body.newVsRecurring).toMatchObject({
      new: {
        ordersCount: 1,
        customersCount: 1,
        revenue: 300,
        ordersPercentage: 33.3,
        revenuePercentage: 20,
      },
      recurring: {
        ordersCount: 2,
        customersCount: 1,
        revenue: 1200,
        ordersPercentage: 66.7,
        revenuePercentage: 80,
      },
    });
  });

  it('devuelve el ranking histórico sin cancelados, invitados ni administradores', async () => {
    const response = await request(app)
      .get('/api/admin/reports/customers/top?limit=10')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
    expect(response.body.data[0]).toMatchObject({
      rank: 1,
      userId: customerAId,
      name: 'Ana Activa',
      ordersCount: 3,
      totalSpent: 1500,
      averageTicket: 500,
    });
    expect(response.body.data[1]).toMatchObject({
      rank: 2,
      userId: customerBId,
      ordersCount: 1,
      totalSpent: 300,
    });
    expect(response.body.totals).toEqual({
      customersCount: 3,
      revenue: 1900,
    });
  });

  it('agrupa pedidos por día y horario con totales consistentes', async () => {
    const response = await request(app)
      .get(
        `/api/admin/reports/customers/activity?period=month&month=${currentMonth()}`,
      )
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.scope.ordersCount).toBe(3);
    expect(response.body.byDay).toHaveLength(7);
    expect(response.body.byHour).toHaveLength(24);
    expect(
      response.body.byDay.reduce(
        (sum: number, row: { ordersCount: number }) => sum + row.ordersCount,
        0,
      ),
    ).toBe(3);
    expect(
      response.body.byHour.reduce(
        (sum: number, row: { ordersCount: number }) => sum + row.ordersCount,
        0,
      ),
    ).toBe(3);
    expect(response.body.peakDay).not.toBeNull();
    expect(response.body.peakHour).not.toBeNull();
  });

  it('calcula preferencias por producto y categoría sin pedidos cancelados', async () => {
    const response = await request(app)
      .get(
        `/api/admin/reports/customers/preferences?period=month&month=${currentMonth()}&limit=10`,
      )
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.totals).toEqual({
      unitsSold: 10,
      ordersCount: 3,
    });
    expect(response.body.products[0]).toMatchObject({
      name: 'Pizza Muzza',
      categoryName: 'Pizzas',
      unitsSold: 6,
      ordersCount: 3,
      revenue: 600,
      unitsPercentage: 60,
    });
    expect(response.body.products).toHaveLength(2);
    expect(response.body.products).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Empanada',
          categoryName: 'Empanadas',
          unitsSold: 4,
          revenue: 400,
        }),
      ]),
    );
    expect(response.body.categories[0]).toMatchObject({
      name: 'Pizzas',
      unitsSold: 6,
      revenue: 600,
      unitsPercentage: 60,
    });
  });

  it('lista clientes inactivos con desglose de historial y sin compras', async () => {
    const response = await request(app)
      .get('/api/admin/reports/customers/inactive?days=35')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      inactiveCount: 3,
      withHistory: 1,
      neverPurchased: 2,
      totalCustomers: 6,
    });
    expect(response.body.data).toHaveLength(3);
    expect(response.body.pagination).toMatchObject({
      page: 1,
      limit: 20,
      total: 3,
      totalPages: 1,
    });
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Inés Historial',
          ordersCount: 1,
          totalSpent: 100,
          neverPurchased: false,
        }),
        expect.objectContaining({
          name: 'Nora Nunca',
          ordersCount: 0,
          totalSpent: 0,
          neverPurchased: true,
        }),
      ]),
    );
    expect(
      response.body.data.some(
        (row: { name: string }) => row.name === 'Rita Reciente',
      ),
    ).toBe(false);
  });

  it('acota los clientes inactivos a la sucursal solicitada', async () => {
    const response = await request(app)
      .get(
        `/api/admin/reports/customers/inactive?branchId=${BRANCH_ID}&days=35`,
      )
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      inactiveCount: 2,
      withHistory: 1,
      neverPurchased: 1,
      totalCustomers: 5,
    });
    expect(response.body.data).toHaveLength(2);
    expect(
      response.body.data.some(
        (row: { name: string }) => row.name === 'Olga Otra',
      ),
    ).toBe(false);
  });

  it('valida los parámetros de consulta', async () => {
    const topResponse = await request(app)
      .get('/api/admin/reports/customers/top?limit=15')
      .set('Cookie', adminCookie);
    const inactiveResponse = await request(app)
      .get('/api/admin/reports/customers/inactive?days=0')
      .set('Cookie', adminCookie);

    expect(topResponse.status).toBe(400);
    expect(inactiveResponse.status).toBe(400);
  });
});
