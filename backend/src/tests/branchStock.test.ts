import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  Category,
  Product,
  BranchProduct,
  Role,
  User,
} from '../models/index';
import { createTestSettings } from './testSettings';

const BRANCH_A_ID = '11111111-1111-1111-1111-111111111111';
const BRANCH_B_ID = '22222222-2222-2222-2222-222222222222';

let adminCookie: string;
let clientCookie: string;
let categoryId: string;
let pizzaId: string;
let sodaId: string;

describe('Branch Stock Management & Smart Routing Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await createTestSettings();

    // 1. Branches:
    // Branch A en Centro (-34.6037, -58.3816)
    // Branch B en Palermo (-34.5880, -58.4300)
    await Branch.create({
      id: BRANCH_A_ID,
      name: 'Sucursal Centro',
      street: 'Av. Corrientes',
      number: '1000',
      city: 'CABA',
      phone: '1140001000',
      imageUrl: 'http://test.com/centro.png',
      latitude: -34.6037,
      longitude: -58.3816,
      isActive: true,
    });

    await Branch.create({
      id: BRANCH_B_ID,
      name: 'Sucursal Palermo',
      street: 'Av. Santa Fe',
      number: '3000',
      city: 'CABA',
      phone: '1140002000',
      imageUrl: 'http://test.com/palermo.png',
      latitude: -34.588,
      longitude: -58.43,
      isActive: true,
    });

    // 2. Roles & Users
    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    const clientRole = await Role.create({ name: 'usuario' });

    await User.create({
      first_name: 'Admin',
      last_name: 'Stock',
      email: 'admin.stock@example.com',
      password,
      phone: '1111111111',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    await User.create({
      first_name: 'Client',
      last_name: 'Stock',
      email: 'client.stock@example.com',
      password,
      phone: '2222222222',
      active: true,
      roleId: clientRole.id,
      branchId: BRANCH_A_ID,
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin.stock@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'client.stock@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];

    // 3. Products
    const category = await Category.create({
      name: 'Comidas y Bebidas',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const pizza = await Product.create({
      name: 'Pizza Especial',
      description: 'Queso y jamón',
      price: 2000,
      imageUrl: 'http://test.com/pizza.png',
      stock: 50,
      isAvailable: true,
      categoryId,
    });
    pizzaId = pizza.id;

    const soda = await Product.create({
      name: 'Gaseosa Cola',
      description: '500ml',
      price: 800,
      imageUrl: 'http://test.com/soda.png',
      stock: 50,
      isAvailable: true,
      categoryId,
    });
    sodaId = soda.id;
  });

  beforeEach(async () => {
    // Reset BranchProduct initial stock state
    await BranchProduct.destroy({ where: {} });
    await BranchProduct.bulkCreate([
      {
        branchId: BRANCH_A_ID,
        productId: pizzaId,
        stock: 10,
        minStockAlert: 5,
        isAvailable: true,
      },
      {
        branchId: BRANCH_A_ID,
        productId: sodaId,
        stock: 2,
        minStockAlert: 5,
        isAvailable: true,
      },
      {
        branchId: BRANCH_B_ID,
        productId: pizzaId,
        stock: 20,
        minStockAlert: 5,
        isAvailable: true,
      },
      {
        branchId: BRANCH_B_ID,
        productId: sodaId,
        stock: 15,
        minStockAlert: 5,
        isAvailable: true,
      },
    ]);
  });

  describe('Endpoints Admin de Gestión de Stock', () => {
    it('GET /api/admin/branches/:branchId/stock devuelve productos con sus niveles de stock', async () => {
      const res = await request(app)
        .get(`/api/admin/branches/${BRANCH_A_ID}/stock`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);

      const sodaBp = res.body.data.find((item: any) => item.productId === sodaId);
      expect(sodaBp).toBeDefined();
      expect(sodaBp.stock).toBe(2);
      expect(sodaBp.stockLevel).toBe('low_stock'); // stock <= minStockAlert

      const pizzaBp = res.body.data.find((item: any) => item.productId === pizzaId);
      expect(pizzaBp).toBeDefined();
      expect(pizzaBp.stock).toBe(10);
      expect(pizzaBp.stockLevel).toBe('ok');
    });

    it('Filtro lowStock=true devuelve solo productos con stock bajo o en alerta', async () => {
      const res = await request(app)
        .get(`/api/admin/branches/${BRANCH_A_ID}/stock?lowStock=true`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].productId).toBe(sodaId);
    });

    it('Filtro optimalStock=true devuelve solo productos con stock óptimo', async () => {
      const res = await request(app)
        .get(`/api/admin/branches/${BRANCH_A_ID}/stock?optimalStock=true`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].productId).toBe(pizzaId);
      expect(res.body.data[0].stockLevel).toBe('ok');
    });

    it('Devuelve paginación con metadatos correctos (page, limit, total, totalPages)', async () => {
      const res = await request(app)
        .get(`/api/admin/branches/${BRANCH_A_ID}/stock?page=1&limit=10`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.limit).toBe(10);
      expect(res.body.pagination.total).toBe(2);
      expect(res.body.pagination.totalPages).toBe(1);
    });

    it('Oculta productos de categorías inactivas y no los cuenta en el resumen', async () => {
      const inactiveCategory = await Category.create({
        name: 'Categoría inactiva stock',
        imageUrl: 'http://test.com/inactiva.png',
        isActive: false,
      });
      const hiddenProduct = await Product.create({
        name: 'Producto de categoría inactiva',
        description: null,
        price: 1000,
        imageUrl: 'http://test.com/oculto.png',
        stock: 100,
        isAvailable: true,
        categoryId: inactiveCategory.id,
      });
      await BranchProduct.create({
        branchId: BRANCH_A_ID,
        productId: hiddenProduct.id,
        stock: 99,
        minStockAlert: 5,
        isAvailable: true,
      });

      const res = await request(app)
        .get(`/api/admin/branches/${BRANCH_A_ID}/stock?limit=100`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(
        res.body.data.some((item: { productId: string }) => item.productId === hiddenProduct.id),
      ).toBe(false);
      expect(res.body.pagination.total).toBe(2);
      expect(res.body.summary).toMatchObject({
        total: 2,
        optimal: 1,
        lowStock: 1,
        outOfStock: 0,
      });
    });

    it('PUT /api/admin/branches/:branchId/stock/:productId actualiza el stock y umbral', async () => {
      const res = await request(app)
        .put(`/api/admin/branches/${BRANCH_A_ID}/stock/${sodaId}`)
        .set('Cookie', adminCookie)
        .send({
          stock: 30,
          minStockAlert: 8,
          isAvailable: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.stock).toBe(30);
      expect(res.body.data.minStockAlert).toBe(8);
      expect(res.body.data.stockLevel).toBe('ok');

      // Verificar persistencia
      const bp = await BranchProduct.findOne({
        where: { branchId: BRANCH_A_ID, productId: sodaId },
      });
      expect(bp?.stock).toBe(30);
    });

    it('Rechaza acceso a usuarios no administradores', async () => {
      const res = await request(app)
        .get(`/api/admin/branches/${BRANCH_A_ID}/stock`)
        .set('Cookie', clientCookie);

      expect(res.status).toBe(403);
    });
  });

  describe('Asignación Inteligente de Sucursal por Stock y Distancia', () => {
    it('Asigna la sucursal más cercana (Branch A) si tiene stock de todo el pedido', async () => {
      // Pedido de 2 pizzas y 1 soda (Branch A tiene 10 pizzas y 2 sodas)
      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', clientCookie)
        .send({
          deliveryAddress: 'Av. Corrientes 1050, CABA', // Pegado a Branch A
          paymentMethod: 'Efectivo',
          items: [
            { productId: pizzaId, quantity: 2 },
            { productId: sodaId, quantity: 1 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.branchId).toBe(BRANCH_A_ID);
      // Verificar que se descontó el stock en Branch A
      const bpPizzaA = await BranchProduct.findOne({
        where: { branchId: BRANCH_A_ID, productId: pizzaId },
      });
      const bpSodaA = await BranchProduct.findOne({
        where: { branchId: BRANCH_A_ID, productId: sodaId },
      });
      expect(bpPizzaA?.stock).toBe(8); // 10 - 2
      expect(bpSodaA?.stock).toBe(1); // 2 - 1

      // Branch B no se alteró
      const bpPizzaB = await BranchProduct.findOne({
        where: { branchId: BRANCH_B_ID, productId: pizzaId },
      });
      expect(bpPizzaB?.stock).toBe(20);
    });

    it('Salta automáticamente a la siguiente sucursal (Branch B) si a la más cercana le falta stock', async () => {
      // Branch A tiene solo 2 sodas. Solicitamos 5 sodas y 1 pizza.
      // Branch B sí tiene 15 sodas y 20 pizzas.
      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', clientCookie)
        .send({
          deliveryAddress: 'Av. Corrientes 1050, CABA', // Cercano a Branch A
          paymentMethod: 'Efectivo',
          items: [
            { productId: pizzaId, quantity: 1 },
            { productId: sodaId, quantity: 5 },
          ],
        });

      expect(res.status).toBe(201);
      // El pedido debe saltar a Branch B!
      expect(res.body.data.branchId).toBe(BRANCH_B_ID);

      // Verificar descuento en Branch B
      const bpSodaB = await BranchProduct.findOne({
        where: { branchId: BRANCH_B_ID, productId: sodaId },
      });
      expect(bpSodaB?.stock).toBe(10); // 15 - 5

      // Branch A quedó intacta
      const bpSodaA = await BranchProduct.findOne({
        where: { branchId: BRANCH_A_ID, productId: sodaId },
      });
      expect(bpSodaA?.stock).toBe(2);
    });

    it('Informa claramente error si un producto supera el stock máximo de cualquier sucursal', async () => {
      // Pedimos 50 pizzas cuando el máximo en cualquier sucursal es 20 (Branch B)
      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', clientCookie)
        .send({
          deliveryAddress: 'Av. Corrientes 1050, CABA',
          paymentMethod: 'Efectivo',
          items: [{ productId: pizzaId, quantity: 50 }],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('Pizza Especial');
      expect(res.body.error.message).toContain('unidades disponibles en tu zona');
      expect(res.body.error.message).toContain('reduce la cantidad');
    });

    it('Informa claramente si un producto está totalmente agotado en todas las sucursales', async () => {
      // Agotamos soda en ambas sucursales
      await BranchProduct.update({ stock: 0 }, { where: { productId: sodaId } });

      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', clientCookie)
        .send({
          deliveryAddress: 'Av. Corrientes 1050, CABA',
          paymentMethod: 'Efectivo',
          items: [{ productId: sodaId, quantity: 1 }],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('Gaseosa Cola');
      expect(res.body.error.message).toContain('está agotado en todas las sucursales');
      expect(res.body.error.message).toContain('quítalo del carrito');
    });

    it('Restituye el stock en la sucursal asignada cuando se cancela el pedido', async () => {
      // Crear pedido en Branch B
      const created = await request(app)
        .post('/api/orders')
        .set('Cookie', clientCookie)
        .send({
          branchId: BRANCH_B_ID,
          paymentMethod: 'Efectivo',
          items: [{ productId: pizzaId, quantity: 3 }],
        });

      expect(created.status).toBe(201);
      const orderId = created.body.data.id;

      // Verificar que el stock bajó en Branch B
      const bpBefore = await BranchProduct.findOne({
        where: { branchId: BRANCH_B_ID, productId: pizzaId },
      });
      expect(bpBefore?.stock).toBe(17); // 20 - 3

      // Cancelar pedido
      const cancelRes = await request(app)
        .patch(`/api/orders/${orderId}/cancel`)
        .set('Cookie', clientCookie)
        .send({ reason: 'Motivo de cancelación de prueba' });

      expect(cancelRes.status).toBe(200);

      // Verificar que se restituyeron las 3 unidades en Branch B
      const bpAfter = await BranchProduct.findOne({
        where: { branchId: BRANCH_B_ID, productId: pizzaId },
      });
      expect(bpAfter?.stock).toBe(20);
    });

    it('previewEstimate recalcula un tiempo de viaje mayor si salta a una sucursal más lejana por stock', async () => {
      // Pedido con stock en la sucursal más cercana (Branch A): 1 pizza
      const previewA = await request(app)
        .post('/api/orders/estimate-preview')
        .set('Cookie', clientCookie)
        .send({
          deliveryAddress: 'Av. Corrientes 1050, CABA',
          items: [{ productId: pizzaId, quantity: 1 }],
        });
      expect(previewA.status).toBe(200);
      expect(previewA.body.data.branchId).toBe(BRANCH_A_ID);
      expect(previewA.body.data.branchName).toBe('Sucursal Centro');

      // Pedido que a Branch A le falta stock (5 sodas): salta a Branch B
      const previewB = await request(app)
        .post('/api/orders/estimate-preview')
        .set('Cookie', clientCookie)
        .send({
          deliveryAddress: 'Av. Corrientes 1050, CABA',
          items: [
            { productId: pizzaId, quantity: 1 },
            { productId: sodaId, quantity: 5 },
          ],
        });
      expect(previewB.status).toBe(200);
      expect(previewB.body.data.branchId).toBe(BRANCH_B_ID);
      expect(previewB.body.data.branchName).toBe('Sucursal Palermo');

      // El tiempo de viaje desde Palermo (más lejos de Corrientes 1050) es mayor al del Centro
      if (previewA.body.data.tripMinutes != null && previewB.body.data.tripMinutes != null) {
        expect(previewB.body.data.tripMinutes).toBeGreaterThan(previewA.body.data.tripMinutes);
        expect(previewB.body.data.totalMinutes).toBeGreaterThan(previewA.body.data.totalMinutes);
      }
    });

    it('Al consumir un producto con stock 1, queda en 0 (nunca -1) y genera alerta Stock Agotado', async () => {
      // 1. Establecer stock en 1 para pizzaId en Branch A
      await BranchProduct.update(
        { stock: 1, minStockAlert: 5 },
        { where: { branchId: BRANCH_A_ID, productId: pizzaId } },
      );

      // Limpiar notificaciones previas para aislar el test
      const { Notification } = await import('../models/index');
      await Notification.destroy({ where: {} });

      // 2. Pedir 1 pizza a Branch A
      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', clientCookie)
        .send({
          branchId: BRANCH_A_ID,
          deliveryAddress: 'Av. Corrientes 1050, CABA',
          paymentMethod: 'Efectivo',
          items: [{ productId: pizzaId, quantity: 1 }],
        });

      expect(res.status).toBe(201);

      // 3. Verificar que el stock en branch_products quedó EXACTAMENTE en 0 (no -1)
      const bpPizza = await BranchProduct.findOne({
        where: { branchId: BRANCH_A_ID, productId: pizzaId },
      });
      expect(bpPizza?.stock).toBe(0);

      // 4. Esperar micro-tick para que notifyAdmin complete su inserción asíncrona
      await new Promise((r) => setTimeout(r, 150));

      // Verificar que se emitió la alerta con título "Stock Agotado: Pizza Especial" y remainingStock: 0
      const notif = await Notification.findOne({
        where: { type: 'stock_alert' },
        order: [['createdAt', 'DESC']],
      });
      expect(notif).toBeDefined();
      expect(notif?.title).toBe('Stock Agotado: Pizza Especial');
      expect(notif?.message).toBe('Pizza Especial se ha agotado en Sucursal Centro.');
      expect(notif?.message).not.toContain('-1');
      expect((notif?.metadata as any)?.remainingStock).toBe(0);
    });
  });
});
