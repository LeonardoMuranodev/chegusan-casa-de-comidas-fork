import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  Branch,
  Category,
  OrderPromotion,
  Product,
  Promotion,
  Role,
  User,
  sequelize,
} from '../models';
import { createTestSettings } from './testSettings';

describe('Promociones aplicadas a pedidos', () => {
  let userCookie: string;
  let branchId: string;
  let burgerId: string;
  let friesId: string;
  let waterId: string;
  let off15Id: string;
  let twoForOneId: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await createTestSettings();

    const branch = await Branch.create({
      name: 'Sucursal Promociones',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/branch.png',
      isActive: true,
    });
    branchId = branch.id;

    const role = await Role.create({ name: 'usuario' });
    const password = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Cliente',
      last_name: 'Promociones',
      email: 'order.promotions@example.com',
      password,
      phone: '1234567890',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'order.promotions@example.com',
      password: 'Password123!',
    });
    userCookie = login.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Comidas',
      imageUrl: 'http://test.com/category.png',
    });

    const burger = await Product.create({
      name: 'Hamburguesa Promo',
      description: null,
      price: 1000,
      imageUrl: 'http://test.com/burger.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    burgerId = burger.id;

    const fries = await Product.create({
      name: 'Papas Promo',
      description: null,
      price: 500,
      imageUrl: 'http://test.com/fries.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    friesId = fries.id;

    const water = await Product.create({
      name: 'Agua Promo',
      description: null,
      price: 300,
      imageUrl: 'http://test.com/water.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    waterId = water.id;

    const off15 = await Promotion.create({
      name: '15% en comidas',
      type: 'off_15',
      description: null,
      discountPercent: 15,
      validDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: '00:00',
      endTime: '23:59',
      imageUrl: null,
      isActive: true,
      branchId: null,
    });
    off15Id = off15.id;
    await off15.setProducts([burger, fries]);

    const twoForOne = await Promotion.create({
      name: '2x1 Hamburguesa',
      type: 'two_for_one',
      description: null,
      discountPercent: null,
      validDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: '00:00',
      endTime: '23:59',
      imageUrl: null,
      isActive: true,
      branchId: null,
    });
    twoForOneId = twoForOne.id;
    await twoForOne.setProducts([burger]);
  });

  const createOrder = (items: { productId: string; quantity: number }[]) =>
    request(app)
      .post('/api/orders')
      .set('Cookie', userCookie)
      .send({ branchId, paymentMethod: 'Efectivo', items });

  it('persiste una promo de línea y la devuelve al crear el pedido', async () => {
    const response = await createOrder([
      { productId: burgerId, quantity: 1 },
      { productId: friesId, quantity: 1 },
    ]);

    expect(response.status).toBe(201);
    expect(Number(response.body.data.discount)).toBe(225);
    expect(response.body.data.appliedPromotions).toEqual([
      expect.objectContaining({
        promotionId: off15Id,
        promotionName: '15% en comidas',
        promotionType: 'off_15',
        discountPercent: 15,
        discountAmount: 225,
        source: 'line',
        units: 2,
      }),
    ]);

    const rows = await OrderPromotion.findAll({ where: { orderId: response.body.data.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      promotionId: off15Id,
      promotionName: '15% en comidas',
      promotionType: 'off_15',
      source: 'line',
      units: 2,
    });
    expect(Number(rows[0].discountAmount)).toBe(225);
  });

  it('persiste el tipo de la promo ganadora cuando compite con otra', async () => {
    const response = await createOrder([{ productId: burgerId, quantity: 2 }]);

    expect(response.status).toBe(201);
    expect(Number(response.body.data.discount)).toBe(1000);
    expect(response.body.data.appliedPromotions).toEqual([
      expect.objectContaining({
        promotionId: twoForOneId,
        promotionName: '2x1 Hamburguesa',
        promotionType: 'two_for_one',
        discountAmount: 1000,
        source: 'line',
        units: 2,
      }),
    ]);

    const rows = await OrderPromotion.findAll({ where: { orderId: response.body.data.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].promotionType).toBe('two_for_one');
  });

  it('no registra promociones cuando el pedido no aplica ninguna', async () => {
    const response = await createOrder([{ productId: waterId, quantity: 2 }]);

    expect(response.status).toBe(201);
    expect(Number(response.body.data.discount)).toBe(0);
    expect(response.body.data.appliedPromotions).toEqual([]);

    const rows = await OrderPromotion.findAll({ where: { orderId: response.body.data.id } });
    expect(rows).toHaveLength(0);
  });

  it('incluye las promociones en el detalle y el listado de pedidos', async () => {
    const created = await createOrder([
      { productId: burgerId, quantity: 1 },
      { productId: friesId, quantity: 1 },
    ]);
    const orderId = created.body.data.id;

    const detail = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Cookie', userCookie);

    expect(detail.status).toBe(200);
    expect(detail.body.data.appliedPromotions).toHaveLength(1);
    expect(detail.body.data.appliedPromotions[0]).toMatchObject({
      promotionId: off15Id,
      promotionType: 'off_15',
      source: 'line',
    });

    const list = await request(app)
      .get('/api/orders')
      .set('Cookie', userCookie);

    expect(list.status).toBe(200);
    const listed = list.body.data.find((order: { id: string }) => order.id === orderId);
    expect(listed.appliedPromotions).toHaveLength(1);
    expect(listed.appliedPromotions[0].promotionId).toBe(off15Id);
  });
});
