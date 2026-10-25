import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { Branch, BranchProduct, BranchSchedule, Category, Product, Role, User, sequelize } from '../models';

describe('Order Routing with Branch Schedules (Pre-filtro temporal)', () => {
  let userToken: string;
  let branchOpenId: string;
  let branchClosedId: string;
  let productId: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    // Sucursal 1 (Caballito): Siempre abierta (00:00 a 23:59 todos los días 0..6)
    const bOpen = await Branch.create({
      id: '11111111-aaaa-1111-aaaa-111111111111',
      name: 'Sucursal Abierta',
      street: 'Av Rivadavia',
      number: '5000',
      city: 'Caballito',
      phone: '1122334455',
      imageUrl: 'http://img.png',
      latitude: -34.6186,
      longitude: -58.4385,
      isActive: true,
    });
    branchOpenId = bOpen.id;
    for (let day = 0; day <= 6; day++) {
      await BranchSchedule.create({
        branchId: bOpen.id,
        dayOfWeek: day,
        openingTime: '00:00',
        closingTime: '23:59',
      });
    }

    // Sucursal 2 (Palermo): Cerrada (sólo abre de 03:00 a 04:00 de la madrugada)
    const bClosed = await Branch.create({
      id: '22222222-bbbb-2222-bbbb-222222222222',
      name: 'Sucursal Cerrada',
      street: 'Av Santa Fe',
      number: '3000',
      city: 'Palermo',
      phone: '1122334455',
      imageUrl: 'http://img.png',
      latitude: -34.5886,
      longitude: -58.4105,
      isActive: true,
    });
    branchClosedId = bClosed.id;
    for (let day = 0; day <= 6; day++) {
      await BranchSchedule.create({
        branchId: bClosed.id,
        dayOfWeek: day,
        openingTime: '03:00',
        closingTime: '04:00',
      });
    }

    const roleUser = await Role.create({ name: 'usuario' });
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Cliente',
      last_name: 'Test',
      email: 'cliente@test.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: roleUser.id,
      branchId: branchOpenId,
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cliente@test.com', password: 'Password123!' });
    userToken = loginRes.headers['set-cookie'][0];

    const cat = await Category.create({ name: 'Burgers', imageUrl: 'http://img.png' });
    const prod = await Product.create({
      name: 'Burger Doble',
      description: 'Doble carne',
      price: 2500,
      categoryId: cat.id,
      imageUrl: 'http://img.png',
      stock: 10,
    });
    productId = prod.id;

    // Ambas sucursales tienen stock
    await BranchProduct.create({
      branchId: branchOpenId,
      productId,
      stock: 50,
      optimalStock: 20,
      lowStockThreshold: 5,
    });
    await BranchProduct.create({
      branchId: branchClosedId,
      productId,
      stock: 50,
      optimalStock: 20,
      lowStockThreshold: 5,
    });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('asigna la sucursal abierta e ignora la sucursal cerrada a pesar de estar activa y tener stock', async () => {
    // La dirección está mucho más cerca de Palermo (Sucursal Cerrada),
    // pero el pre-filtro temporal debe descartar Palermo y asignar Caballito (Abierta).
    const res = await request(app)
      .post('/api/orders')
      .set('Cookie', userToken)
      .send({
        deliveryAddress: 'Av Santa Fe 3100, Palermo',
        items: [{ productId, quantity: 2 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.branchId).toBe(branchOpenId);
  });

  it('rechaza con BRANCH_CLOSED si se intenta forzar una sucursal en horario de receso o cerrada', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Cookie', userToken)
      .send({
        branchId: branchClosedId,
        deliveryAddress: 'Av Santa Fe 3100, Palermo',
        items: [{ productId, quantity: 1 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BRANCH_CLOSED');
  });

  it('rechaza con BRANCH_REASSIGNED si la sucursal prevista cerró en el medio pero otra abierta puede tomarlo', async () => {
    // El cliente vio en el estimate que lo tomaría Palermo (branchClosedId),
    // pero al comprar, Palermo está cerrada y Caballito (branchOpenId) tomaría el pedido.
    const res = await request(app)
      .post('/api/orders')
      .set('Cookie', userToken)
      .send({
        expectedBranchId: branchClosedId,
        deliveryAddress: 'Av Santa Fe 3100, Palermo',
        items: [{ productId, quantity: 1 }],
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BRANCH_REASSIGNED');
    expect(res.body.error.message).toContain('Sucursal Abierta');
    expect(res.body.error.details.newBranchId).toBe(branchOpenId);
    expect(res.body.error.details.newBranchName).toBe('Sucursal Abierta');
  });
});
