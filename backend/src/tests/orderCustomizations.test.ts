import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Category, Product } from '../models/index';
import bcrypt from 'bcryptjs';
import { createTestSettings } from './testSettings';

describe('Order Customizations Tests', () => {
  let userCookie: string;
  let adminCookie: string;
  let branchId: string;

  let plainProductId: string;
  let pizzaId: string;
  let burgerId: string;

  let muzzaOptionId: string;
  let oreganoOptionId: string;
  let chicoOptionId: string;
  let grandeOptionId: string;
  let clasicoOptionId: string;
  let picanteOptionId: string;
  let cheddarOptionId: string;
  let pancetaOptionId: string;
  let cebollaOptionId: string;

  const readOptionIds = (options: { id: string; type: string; name: string }[]) => {
    const byName = new Map(options.map((option) => [option.name, option.id]));
    muzzaOptionId = byName.get('Muzzarella')!;
    oreganoOptionId = byName.get('Orégano')!;
    chicoOptionId = byName.get('Chico')!;
    grandeOptionId = byName.get('Grande')!;
    clasicoOptionId = byName.get('Clásico')!;
    picanteOptionId = byName.get('Picante')!;
    cheddarOptionId = byName.get('Cheddar')!;
    pancetaOptionId = byName.get('Panceta')!;
    cebollaOptionId = byName.get('Cebolla')!;
  };

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await createTestSettings();

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const branch = await Branch.create({
      name: 'Test Branch Customizations',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });
    branchId = branch.id;

    const userRole = await Role.create({ name: 'usuario' });
    const adminRole = await Role.create({ name: 'administrador' });

    await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'customuser@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: userRole.id,
      branchId: branch.id,
    });
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customuser@example.com', password: 'Password123!' });
    userCookie = userLogin.headers['set-cookie'][0];

    await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'customadmin@example.com',
      password: hashedPassword,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customadmin@example.com', password: 'Password123!' });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Test Customizations',
      imageUrl: 'http://test.com/cat.png',
    });

    const plain = await Product.create({
      name: 'Producto Sin Opciones',
      price: 1000,
      imageUrl: 'http://test.com/plain.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    plainProductId = plain.id;

    const pizza = await Product.create({
      name: 'Pizza',
      price: 1500,
      imageUrl: 'http://test.com/pizza.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    pizzaId = pizza.id;

    const burger = await Product.create({
      name: 'Hamburguesa',
      price: 2000,
      imageUrl: 'http://test.com/burger.png',
      stock: 100,
      isAvailable: true,
      categoryId: category.id,
    });
    burgerId = burger.id;

    const putPizza = await request(app)
      .put(`/api/products/${pizzaId}/options`)
      .set('Cookie', adminCookie)
      .send({
        options: [
          { type: 'extra', name: 'Muzzarella', priceDelta: 250, sortOrder: 0 },
          { type: 'remove', name: 'Orégano', priceDelta: 0, sortOrder: 1 },
        ],
      });
    expect(putPizza.status).toBe(200);

    const putBurger = await request(app)
      .put(`/api/products/${burgerId}/options`)
      .set('Cookie', adminCookie)
      .send({
        options: [
          { type: 'size', name: 'Chico', priceDelta: 0, sortOrder: 0 },
          { type: 'size', name: 'Grande', priceDelta: 600, sortOrder: 1 },
          { type: 'flavor', name: 'Clásico', priceDelta: 0, sortOrder: 2 },
          { type: 'flavor', name: 'Picante', priceDelta: 50, sortOrder: 3 },
          { type: 'extra', name: 'Cheddar', priceDelta: 200, sortOrder: 4 },
          { type: 'extra', name: 'Panceta', priceDelta: 300, sortOrder: 5 },
          { type: 'remove', name: 'Cebolla', priceDelta: 0, sortOrder: 6 },
        ],
      });
    expect(putBurger.status).toBe(200);
    readOptionIds(
      (putPizza.body.data.options as { id: string; type: string; name: string }[]).concat(
        putBurger.body.data.options as { id: string; type: string; name: string }[],
      ),
    );
  });

  const createOrder = (items: Record<string, unknown>[]) =>
    request(app)
      .post('/api/orders')
      .set('Cookie', userCookie)
      .send({ items, branchId });

  const detailOf = (
    order: {
      orderDetails: {
        unitPrice: number;
        product: { id: string };
        customizations: {
          optionId: string;
          type: string;
          name: string;
          priceDelta: number;
        }[];
      }[];
    },
    productId: string,
  ) => order.orderDetails.find((detail) => detail.product.id === productId)!;

  describe('precios con personalizaciones', () => {
    it('crea un pedido sin personalizaciones para un producto sin opciones', async () => {
      const response = await createOrder([{ productId: plainProductId, quantity: 1 }]);

      expect(response.status).toBe(201);
      const order = response.body.data;
      const detail = detailOf(order, plainProductId);
      expect(detail.unitPrice).toBe(1000);
      expect(detail.customizations).toEqual([]);
      expect(Number(order.total)).toBe(1000);
      expect(Number(order.discount)).toBe(0);
    });

    it('suma el precio de los ingredientes adicionales', async () => {
      const response = await createOrder([
        { productId: pizzaId, quantity: 1, optionIds: [muzzaOptionId] },
      ]);

      expect(response.status).toBe(201);
      const order = response.body.data;
      const detail = detailOf(order, pizzaId);
      expect(detail.unitPrice).toBe(1750);
      expect(detail.customizations).toHaveLength(1);
      expect(detail.customizations[0]).toMatchObject({
        optionId: muzzaOptionId,
        type: 'extra',
        name: 'Muzzarella',
        priceDelta: 250,
      });
      expect(Number(order.total)).toBe(1750);
    });

    it('un remove no modifica el precio', async () => {
      const response = await createOrder([
        { productId: pizzaId, quantity: 1, optionIds: [oreganoOptionId] },
      ]);

      expect(response.status).toBe(201);
      const detail = detailOf(response.body.data, pizzaId);
      expect(detail.unitPrice).toBe(1500);
      expect(detail.customizations[0]).toMatchObject({ type: 'remove', priceDelta: 0 });
    });

    it('elige tamaño con recargo y sabor', async () => {
      const response = await createOrder([
        { productId: burgerId, quantity: 1, optionIds: [grandeOptionId, clasicoOptionId] },
      ]);

      expect(response.status).toBe(201);
      const detail = detailOf(response.body.data, burgerId);
      expect(detail.unitPrice).toBe(2600);
      expect(detail.customizations).toHaveLength(2);
    });

    it('elige sabor con recargo sobre el tamaño base', async () => {
      const response = await createOrder([
        { productId: burgerId, quantity: 1, optionIds: [chicoOptionId, picanteOptionId] },
      ]);

      expect(response.status).toBe(201);
      const detail = detailOf(response.body.data, burgerId);
      expect(detail.unitPrice).toBe(2050);
    });

    it('combina tamaño, sabor, extra y remove en un mismo ítem', async () => {
      const response = await createOrder([
        {
          productId: burgerId,
          quantity: 1,
          optionIds: [grandeOptionId, clasicoOptionId, cheddarOptionId, cebollaOptionId],
        },
      ]);

      expect(response.status).toBe(201);
      const detail = detailOf(response.body.data, burgerId);
      expect(detail.unitPrice).toBe(2800);
      expect(detail.customizations).toHaveLength(4);
      const types = detail.customizations.map((c: { type: string }) => c.type).sort();
      expect(types).toEqual(['extra', 'flavor', 'remove', 'size']);
    });

    it('mantene líneas independientes para el mismo producto con configuraciones distintas', async () => {
      const response = await createOrder([
        { productId: burgerId, quantity: 1, optionIds: [grandeOptionId, clasicoOptionId] },
        { productId: burgerId, quantity: 1, optionIds: [chicoOptionId, clasicoOptionId, pancetaOptionId] },
      ]);

      expect(response.status).toBe(201);
      const order = response.body.data;
      const unitPrices = order.orderDetails.map((d: { unitPrice: number }) => Number(d.unitPrice));
      expect(unitPrices.sort((a: number, b: number) => a - b)).toEqual([2300, 2600]);
      expect(Number(order.total)).toBe(4900);
    });

    it('calcula el total con cantidad y sin descuentos', async () => {
      const response = await createOrder([
        { productId: burgerId, quantity: 2, optionIds: [grandeOptionId, clasicoOptionId] },
      ]);

      expect(response.status).toBe(201);
      const order = response.body.data;
      expect(Number(order.total)).toBe(5200);
      expect(Number(order.discount)).toBe(0);
    });

    it('ignora los precios que intente enviar el cliente', async () => {
      const response = await createOrder([
        {
          productId: pizzaId,
          quantity: 1,
          unitPrice: 1,
          price: 1,
          optionIds: [muzzaOptionId],
        },
      ]);

      expect(response.status).toBe(201);
      const order = response.body.data;
      expect(detailOf(order, pizzaId).unitPrice).toBe(1750);
      expect(Number(order.total)).toBe(1750);
    });
  });

  describe('validación de personalizaciones', () => {
    it('rechaza una opción que no pertenece al producto', async () => {
      const response = await createOrder([
        { productId: pizzaId, quantity: 1, optionIds: [grandeOptionId] },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('CUSTOMIZATION_OPTION_NOT_FOUND');
    });

    it('rechaza una opción inexistente', async () => {
      const response = await createOrder([
        {
          productId: pizzaId,
          quantity: 1,
          optionIds: ['11111111-1111-1111-1111-111111111111'],
        },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('CUSTOMIZATION_OPTION_NOT_FOUND');
    });

    it('rechaza dos tamaños en el mismo ítem', async () => {
      const response = await createOrder([
        { productId: burgerId, quantity: 1, optionIds: [chicoOptionId, grandeOptionId] },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_CUSTOMIZATION');
    });

    it('rechaza dos sabores en el mismo ítem', async () => {
      const response = await createOrder([
        {
          productId: burgerId,
          quantity: 1,
          optionIds: [chicoOptionId, clasicoOptionId, picanteOptionId],
        },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_CUSTOMIZATION');
    });

    it('exige elegir tamaño cuando el producto ofrece tamaños', async () => {
      const response = await createOrder([{ productId: burgerId, quantity: 1 }]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_CUSTOMIZATION');
      expect(response.body.error.message).toContain('tamaño');
    });

    it('exige elegir sabor cuando el producto ofrece sabores', async () => {
      const response = await createOrder([
        { productId: burgerId, quantity: 1, optionIds: [grandeOptionId] },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_CUSTOMIZATION');
      expect(response.body.error.message).toContain('sabor');
    });

    it('rechaza una opción deshabilitada por el admin', async () => {
      const disable = await request(app)
        .put(`/api/products/${pizzaId}/options`)
        .set('Cookie', adminCookie)
        .send({
          options: [
            { type: 'extra', name: 'Muzzarella', priceDelta: 250, isAvailable: false },
            { type: 'remove', name: 'Orégano', priceDelta: 0, sortOrder: 1 },
          ],
        });
      expect(disable.status).toBe(200);

      const disabledMuzza = (disable.body.data.options as { id: string; name: string }[]).find(
        (option) => option.name === 'Muzzarella',
      )!;

      const response = await createOrder([
        { productId: pizzaId, quantity: 1, optionIds: [disabledMuzza.id] },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('CUSTOMIZATION_OPTION_UNAVAILABLE');
    });
  });

  describe('snapshot histórico', () => {
    it('conserva nombre y precio de las opciones al momento de la compra', async () => {
      const created = await createOrder([
        {
          productId: burgerId,
          quantity: 1,
          optionIds: [grandeOptionId, clasicoOptionId, cheddarOptionId],
        },
      ]);
      expect(created.status).toBe(201);
      const orderId = created.body.data.id as string;

      // El admin cambia precios y nombres de las opciones DESPUÉS de la compra.
      const changed = await request(app)
        .put(`/api/products/${burgerId}/options`)
        .set('Cookie', adminCookie)
        .send({
          options: [
            { type: 'size', name: 'Chico', priceDelta: 100, sortOrder: 0 },
            { type: 'size', name: 'Grande', priceDelta: 999, sortOrder: 1 },
            { type: 'flavor', name: 'Clásico', priceDelta: 0, sortOrder: 2 },
            { type: 'flavor', name: 'Picante', priceDelta: 50, sortOrder: 3 },
            { type: 'extra', name: 'Cheddar doble', priceDelta: 999, sortOrder: 4 },
            { type: 'remove', name: 'Cebolla', priceDelta: 0, sortOrder: 6 },
          ],
        });
      expect(changed.status).toBe(200);

      const detail = await request(app).get(`/api/orders/${orderId}`).set('Cookie', userCookie);
      expect(detail.status).toBe(200);

      const line = detailOf(detail.body.data, burgerId);
      expect(Number(line.unitPrice)).toBe(2800);
      expect(line.customizations).toHaveLength(3);
      expect(line.customizations.map((c: { name: string }) => c.name).sort()).toEqual([
        'Cheddar',
        'Clásico',
        'Grande',
      ]);
      expect(
        line.customizations.find((c: { name: string }) => c.name === 'Cheddar'),
      ).toMatchObject({ priceDelta: 200, optionId: cheddarOptionId });
    });
  });
});
