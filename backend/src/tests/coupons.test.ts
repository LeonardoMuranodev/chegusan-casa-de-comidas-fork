import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  Role,
  User,
  SystemSetting,
  Product,
  Category,
  Coupon,
} from '../models/index';
import { cancelOrderByClient } from '../services/order.service';

const BRANCH_ID = '33333333-3333-3333-3333-333333333333';
const BRANCH_ID_2 = '44444444-4444-4444-4444-444444444444';
let adminCookie: string;
let clientCookie: string;
let clientUser: User;
let testProduct: Product;

describe('Coupons Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Test',
      street: 'Av. Corrientes',
      number: '1234',
      city: 'CABA',
      phone: '1140001000',
      imageUrl: 'http://test.com/central.png',
      latitude: -34.6037,
      longitude: -58.3816,
      isActive: true,
    });

    await Branch.create({
      id: BRANCH_ID_2,
      name: 'Sucursal Test 2',
      street: 'Av. Rivadavia',
      number: '5678',
      city: 'CABA',
      phone: '1140001001',
      imageUrl: 'http://test.com/sucursal2.png',
      latitude: -34.61,
      longitude: -58.4,
      isActive: true,
    });

    await SystemSetting.findOrCreate({
      where: { id: 1 },
      defaults: {
        deliveryBaseCost: 500,
        freeDeliveryThreshold: 50000,
        minOrderAmount: 1000,
        maxOrderAmount: 100000,
        maxItemsPerOrder: 20,
        maxCoverageKm: 15,
        basePrepTimeMinutes: 15,
        storePaused: false,
        storePausedMessage: 'Tienda en pausa',
        promotionStrategy: 'BEST_BENEFIT',
        maxOrderDiscountPercent: 50,
      },
    });

    const category = await Category.create({
      name: 'Pizzas Especiales',
      description: 'Pizzas al horno de leña',
      imageUrl: 'http://test.com/cat.png',
    });

    testProduct = await Product.create({
      name: 'Pizza Napolitana',
      description: 'Tomate, ajo y albahaca',
      price: 10000,
      stock: 50,
      categoryId: category.id,
      imageUrl: 'http://test.com/pizza.png',
      isDrink: false,
      prepTimeMinutes: 15,
    });

    const roleAdmin = await Role.create({ name: 'administrador', description: 'Administrador' });
    const roleClient = await Role.create({ name: 'usuario', description: 'Cliente' });

    const passwordHash = await bcrypt.hash('secret123', 10);
    await User.create({
      first_name: 'Admin',
      last_name: 'Coupons',
      email: 'admin.coupons@pizza.com',
      password: passwordHash,
      roleId: roleAdmin.id,
      branchId: BRANCH_ID,
      phone: '1140001000',
      isActive: true,
    });

    clientUser = await User.create({
      first_name: 'Juan',
      last_name: 'Pérez',
      email: 'juan.coupons@pizza.com',
      password: passwordHash,
      roleId: roleClient.id,
      phone: '1140002000',
      branchId: BRANCH_ID,
      isActive: true,
    });

    const adminLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.coupons@pizza.com', password: 'secret123' });
    adminCookie = adminLoginRes.headers['set-cookie']?.[0] ?? '';

    const clientLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'juan.coupons@pizza.com', password: 'secret123' });
    clientCookie = clientLoginRes.headers['set-cookie']?.[0] ?? '';
  });

  it('permite al administrador crear y listar cupones', async () => {
    const res = await request(app)
      .post('/api/admin/coupons')
      .set('Cookie', adminCookie)
      .send({
        code: 'PROMO20',
        description: '20% de descuento en tu compra',
        discountType: 'percentage',
        discountValue: 20,
        minOrderAmount: 5000,
        maxUsesGlobal: 10,
        maxUsesPerUser: 1,
        isActive: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('PROMO20');
    expect(res.body.data.discountType).toBe('percentage');

    const listRes = await request(app)
      .get('/api/admin/coupons')
      .set('Cookie', adminCookie);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.data.length).toBeGreaterThanOrEqual(1);
    expect(listRes.body.data.data[0].code).toBe('PROMO20');
  });

  it('limita los cupones con sucursal a esa sucursal', async () => {
    const createRes = await request(app)
      .post('/api/admin/coupons')
      .set('Cookie', adminCookie)
      .send({
        code: 'LOCAL10',
        description: 'Solo sucursal 1',
        branchId: BRANCH_ID,
        discountType: 'fixed',
        discountValue: 1000,
        minOrderAmount: 0,
        maxUsesGlobal: 10,
        maxUsesPerUser: 1,
        isActive: true,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.branchId).toBe(BRANCH_ID);

    const ownBranchRes = await request(app)
      .post('/api/coupons/validate')
      .set('Cookie', clientCookie)
      .send({ code: 'LOCAL10', subtotal: 10000, branchId: BRANCH_ID });

    expect(ownBranchRes.status).toBe(200);
    expect(ownBranchRes.body.data.valid).toBe(true);

    const otherBranchRes = await request(app)
      .post('/api/coupons/validate')
      .set('Cookie', clientCookie)
      .send({ code: 'LOCAL10', subtotal: 10000, branchId: BRANCH_ID_2 });

    expect(otherBranchRes.status).toBe(400);
    expect(otherBranchRes.body.error.code).toBe('COUPON_NOT_AVAILABLE_IN_BRANCH');
  });

  it('valida correctamente el cupón en el checkout público', async () => {
    // Subtotal suficiente ($10.000 > $5.000)
    const validRes = await request(app)
      .post('/api/coupons/validate')
      .set('Cookie', clientCookie)
      .send({ code: 'PROMO20', subtotal: 10000 });

    expect(validRes.status).toBe(200);
    expect(validRes.body.data.valid).toBe(true);
    expect(validRes.body.data.calculatedDiscount).toBe(2000); // 20% de 10.000

    // Subtotal insuficiente (< $5.000)
    const invalidSubtotalRes = await request(app)
      .post('/api/coupons/validate')
      .set('Cookie', clientCookie)
      .send({ code: 'PROMO20', subtotal: 3000 });

    expect(invalidSubtotalRes.status).toBe(400);
    expect(invalidSubtotalRes.body.error.code).toBe('COUPON_MIN_AMOUNT_NOT_MET');

    // Código inexistente
    const notFoundRes = await request(app)
      .post('/api/coupons/validate')
      .set('Cookie', clientCookie)
      .send({ code: 'NOEXISTE', subtotal: 10000 });

    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('COUPON_NOT_FOUND');
  });

  it('crea un pedido con observaciones y cupón de descuento aplicado', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Cookie', clientCookie)
      .send({
        branchId: BRANCH_ID,
        items: [{ productId: testProduct.id, quantity: 1 }],
        paymentMethod: 'Efectivo',
        deliveryAddress: 'Av. Corrientes 1300, CABA',
        observations: 'Por favor bien cocida y cortar en 8 porciones',
        couponCode: 'PROMO20',
      });

    if (orderRes.status !== 201) console.log("ORDER_FAIL_BODY:", JSON.stringify(orderRes.body));
    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data;
    expect(order.observations).toBe('Por favor bien cocida y cortar en 8 porciones');
    expect(order.discount).toBe(2000); // 20% de $10.000
    expect(order.total).toBe(8500); // $10.000 - $2.000 + $500 delivery

    // Comprobar que el cupón incrementó sus usos
    const coupon = await Coupon.findOne({ where: { code: 'PROMO20' } });
    expect(coupon?.currentUses).toBe(1);

    // Intentar segundo pedido con el mismo cupón: debe rechazar por maxUsesPerUser = 1
    const secondOrderRes = await request(app)
      .post('/api/orders')
      .set('Cookie', clientCookie)
      .send({
        branchId: BRANCH_ID,
        items: [{ productId: testProduct.id, quantity: 1 }],
        paymentMethod: 'Efectivo',
        deliveryAddress: 'Av. Corrientes 1300, CABA',
        couponCode: 'PROMO20',
      });

    expect(secondOrderRes.status).toBe(400);
    expect(secondOrderRes.body.error.code).toBe('COUPON_USER_LIMIT_EXCEEDED');

    // Cancelar el primer pedido: debe devolver el uso del cupón
    await cancelOrderByClient(order.id, clientUser.id, 'Prueba de cancelación con cupón');

    const couponAfterCancel = await Coupon.findOne({ where: { code: 'PROMO20' } });
    expect(couponAfterCancel?.currentUses).toBe(0);

    // Ahora el cliente puede volver a validar y usar el cupón
    const revalidateRes = await request(app)
      .post('/api/coupons/validate')
      .set('Cookie', clientCookie)
      .send({ code: 'PROMO20', subtotal: 10000 });

    expect(revalidateRes.status).toBe(200);
    expect(revalidateRes.body.data.valid).toBe(true);
  });
});
