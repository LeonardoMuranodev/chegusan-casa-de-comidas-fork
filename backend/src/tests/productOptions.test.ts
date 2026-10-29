import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Category, Product } from '../models/index';
import bcrypt from 'bcryptjs';

describe('Product Options Controller Tests', () => {
  let userCookie: string;
  let adminCookie: string;
  let productId: string;

  const burgerOptions = [
    { type: 'size', name: 'Grande', priceDelta: 600, sortOrder: 0 },
    { type: 'flavor', name: 'Clásico', priceDelta: 0, sortOrder: 1 },
    { type: 'extra', name: 'Cheddar', priceDelta: 200, sortOrder: 2 },
    { type: 'remove', name: 'Cebolla', priceDelta: 0, sortOrder: 3 },
  ];

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const branch = await Branch.create({
      name: 'Test Branch Options',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const userRole = await Role.create({ name: 'usuario' });
    const adminRole = await Role.create({ name: 'administrador' });

    await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'optionsuser@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: userRole.id,
      branchId: branch.id,
    });
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'optionsuser@example.com', password: 'Password123!' });
    userCookie = userLogin.headers['set-cookie'][0];

    await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'optionsadmin@example.com',
      password: hashedPassword,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'optionsadmin@example.com', password: 'Password123!' });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Hamburguesas',
      imageUrl: 'http://test.com/cat.png',
    });
    const product = await Product.create({
      name: 'Hamburguesa Test',
      description: 'Test',
      price: 2000,
      imageUrl: 'http://test.com/image.png',
      stock: 50,
      isAvailable: true,
      categoryId: category.id,
    });
    productId = product.id;
  });

  const putOptions = (options: unknown[], cookie = adminCookie) =>
    request(app).put(`/api/products/${productId}/options`).set('Cookie', cookie).send({ options });

  describe('PUT /api/products/:id/options', () => {
    it('debe guardar las opciones y devolverlas ordenadas por sortOrder', async () => {
      const response = await putOptions(burgerOptions);

      expect(response.status).toBe(200);
      const options = response.body.data.options as {
        type: string;
        name: string;
        priceDelta: number;
        isAvailable: boolean;
        sortOrder: number;
      }[];
      expect(options).toHaveLength(4);
      expect(options.map((o) => o.type)).toEqual(['size', 'flavor', 'extra', 'remove']);
      expect(options[2].name).toBe('Cheddar');
      expect(options[2].priceDelta).toBe(200);
      expect(options.every((o) => o.isAvailable)).toBe(true);
    });

    it('debe reemplazar el conjunto anterior (borra las opciones que ya no vienen)', async () => {
      const response = await putOptions([
        { type: 'size', name: 'Chico', priceDelta: 0 },
        { type: 'extra', name: 'Panceta', priceDelta: 300 },
      ]);

      expect(response.status).toBe(200);
      const options = response.body.data.options as { name: string }[];
      expect(options).toHaveLength(2);
      expect(options.map((o) => o.name).sort()).toEqual(['Chico', 'Panceta']);
    });

    it('debe rechazar precio adicional en una opción de tipo remove', async () => {
      const response = await putOptions([
        { type: 'remove', name: 'Cebolla', priceDelta: 100 },
      ]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('options.0.priceDelta');
    });

    it('debe rechazar un tipo de opción inexistente', async () => {
      const response = await putOptions([{ type: 'salsa', name: 'Ketchup' }]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.issues[0].field).toBe('options.0.type');
    });

    it('debe rechazar un nombre vacío', async () => {
      const response = await putOptions([{ type: 'extra', name: '   ' }]);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('debe aplicar los defaults de priceDelta, isAvailable y sortOrder', async () => {
      const response = await putOptions([{ type: 'extra', name: 'Pepino' }]);

      expect(response.status).toBe(200);
      const option = (response.body.data.options as Record<string, unknown>[])[0];
      expect(option.priceDelta).toBe(0);
      expect(option.isAvailable).toBe(true);
      expect(option.sortOrder).toBe(0);
    });

    it('debe devolver 403 a un cliente autenticado', async () => {
      const response = await putOptions(burgerOptions, userCookie);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('debe devolver 401 sin sesión', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}/options`)
        .send({ options: burgerOptions });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('debe devolver 400 si el id no es un UUID', async () => {
      const response = await request(app)
        .put('/api/products/abc/options')
        .set('Cookie', adminCookie)
        .send({ options: [] });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('debe devolver 404 si el producto no existe', async () => {
      const response = await request(app)
        .put('/api/products/11111111-1111-1111-1111-111111111111/options')
        .set('Cookie', adminCookie)
        .send({ options: [] });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('debe permitir vaciar las opciones del producto', async () => {
      const response = await putOptions([]);

      expect(response.status).toBe(200);
      expect(response.body.data.options).toEqual([]);
    });
  });

  describe('GET /api/products/:id', () => {
    it('debe exponer las opciones del producto en el detalle', async () => {
      await putOptions(burgerOptions);

      const response = await request(app).get(`/api/products/${productId}`);

      expect(response.status).toBe(200);
      const options = response.body.data.options as { name: string; priceDelta: number }[];
      expect(options).toHaveLength(4);
      expect(options.map((o) => o.name)).toContain('Cheddar');
      expect(options[0]).toMatchObject({ type: 'size', name: 'Grande', priceDelta: 600 });
    });

    it('debe devolver un listado de productos sin opciones (sólo el detalle las incluye)', async () => {
      const response = await request(app).get('/api/products');

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).not.toHaveProperty('options');
      expect(response.body.data[0].hasOptions).toBe(true);
    });

    it('no lista productos de categorías inactivas', async () => {
      const inactiveCategory = await Category.create({
        name: 'Categoría inactiva productos',
        imageUrl: 'http://test.com/cat-inactiva.png',
        isActive: false,
      });
      const hiddenProduct = await Product.create({
        name: 'Producto oculto',
        description: null,
        price: 1000,
        imageUrl: 'http://test.com/oculto.png',
        stock: 10,
        isAvailable: true,
        categoryId: inactiveCategory.id,
      });

      const response = await request(app).get('/api/products?limit=100');

      expect(response.status).toBe(200);
      expect(
        response.body.data.some((product: { id: string }) => product.id === hiddenProduct.id),
      ).toBe(false);
    });
  });
});
