import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { sequelize, Branch, Role, User, SystemSetting, Order, OrderPromotion, Product, Category } from '../models/index';
import { checkIsBirthday, getBirthdayBenefitStatus, previewEstimate } from '../services/order.service';
import { computeOrderDiscount } from '../services/promotion.service';

const BRANCH_ID = '11111111-1111-1111-1111-111111111111';
let adminCookie: string;
let clientCookie: string;
let clientUser: User;
let testProduct: Product;

describe('System Settings & Business Rules Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Central',
      street: 'Av. Corrientes',
      number: '1234',
      city: 'CABA',
      phone: '1140001000',
      imageUrl: 'http://test.com/central.png',
      latitude: -34.6037,
      longitude: -58.3816,
      isActive: true,
    });

    await SystemSetting.findOrCreate({
      where: { id: 1 },
      defaults: {
        deliveryBaseCost: 500,
        freeDeliveryThreshold: 5000,
        minOrderAmount: 1500,
        maxOrderAmount: 80000,
        maxItemsPerOrder: 15,
        maxCoverageKm: 12,
        basePrepTimeMinutes: 20,
        storePaused: false,
        storePausedMessage: 'Estamos renovando cocina',
        promotionStrategy: 'BEST_BENEFIT',
        maxOrderDiscountPercent: 40,
        birthdayDiscountEnabled: true,
        birthdayDiscountType: 'percentage',
        birthdayDiscountValue: 25,
        birthdayValidityDays: 5,
      },
    });

    const category = await Category.create({ name: 'Comidas', imageUrl: 'http://test.com/comidas.png' });
    testProduct = await Product.create({
      name: 'Empanada Carne',
      description: 'Deliciosa',
      price: 1500,
      stock: 50,
      imageUrl: 'http://test.com/empanada.png',
      categoryId: category.id,
      prepTimeMinutes: 10, // 10 min prep vs 20 min basePrepTimeMinutes
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    const clientRole = await Role.create({ name: 'usuario' });

    await User.create({
      first_name: 'Admin',
      last_name: 'Config',
      email: 'admin.settings@example.com',
      password,
      phone: '1111111111',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_ID,
    });

    const today = new Date();
    const todayBirthDate = new Date(1995, today.getMonth(), today.getDate());

    clientUser = await User.create({
      first_name: 'Client',
      last_name: 'Birthday',
      email: 'client.settings@example.com',
      password,
      phone: '2222222222',
      birth_date: todayBirthDate,
      active: true,
      roleId: clientRole.id,
      branchId: BRANCH_ID,
    });

    const adminLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.settings@example.com', password: 'Password123!' });
    adminCookie = adminLoginRes.headers['set-cookie']?.[0] || '';

    const clientLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'client.settings@example.com', password: 'Password123!' });
    clientCookie = clientLoginRes.headers['set-cookie']?.[0] || '';
  });

  describe('GET /api/settings (Public)', () => {
    it('returns public settings to unauthenticated users', async () => {
      const res = await request(app).get('/api/settings');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('deliveryBaseCost');
      expect(res.body.data).toHaveProperty('freeDeliveryThreshold');
      expect(res.body.data).toHaveProperty('minOrderAmount');
      expect(res.body.data).toHaveProperty('storePaused');
      expect(res.body.data).toHaveProperty('birthdayDiscountEnabled');
      expect(res.body.data).toHaveProperty('maxOrderDiscountPercent');
    });
  });

  describe('GET /api/settings/birthday-status', () => {
    it('returns isEligible false for unauthenticated requests', async () => {
      const res = await request(app).get('/api/settings/birthday-status');
      expect(res.status).toBe(200);
      expect(res.body.data.isEligible).toBe(false);
    });

    it('returns isEligible true for authenticated user on birthday week', async () => {
      const res = await request(app)
        .get('/api/settings/birthday-status')
        .set('Cookie', clientCookie);
      expect(res.status).toBe(200);
      expect(res.body.data.isBirthday).toBe(true);
      expect(res.body.data.alreadyUsed).toBe(false);
      expect(res.body.data.isEligible).toBe(true);
    });
  });

  describe('Prep Time respects basePrepTimeMinutes', () => {
    it('previewEstimate returns basePrepTimeMinutes even if product prep time is lower', async () => {
      const estimate = await previewEstimate({
        branchId: BRANCH_ID,
        items: [{ productId: testProduct.id, quantity: 1 }],
        deliveryAddress: 'Av. Corrientes 1300, CABA',
      });
      // testProduct has 10 min, but settings has basePrepTimeMinutes: 20
      expect(estimate.prepMinutes).toBe(20);
    });
  });

  describe('Birthday Benefit Restored on Order Cancellation', () => {
    it('restores benefit eligibility when previous birthday order is Cancelado', async () => {
      // 1. Initially eligible
      let status = await getBirthdayBenefitStatus(clientUser.id);
      expect(status.isEligible).toBe(true);

      // 2. Create order with birthday promotion
      const order = await Order.create({
        userId: clientUser.id,
        branchId: BRANCH_ID,
        currentStatus: 'Pendiente',
        total: 1000,
        discount: 250,
      });

      await OrderPromotion.create({
        orderId: order.id,
        promotionName: 'Beneficio Cumpleaños',
        promotionType: 'birthday',
        discountPercent: 25,
        discountAmount: 250,
        source: 'birthday',
      });

      // 3. Now alreadyUsed is true
      status = await getBirthdayBenefitStatus(clientUser.id);
      expect(status.alreadyUsed).toBe(true);
      expect(status.isEligible).toBe(false);

      // 4. Cancel the order
      await order.update({ currentStatus: 'Cancelado' });

      // 5. Benefit is restored!
      status = await getBirthdayBenefitStatus(clientUser.id);
      expect(status.alreadyUsed).toBe(false);
      expect(status.isEligible).toBe(true);
    });
  });

  describe('GET /api/admin/settings & PUT /api/admin/settings', () => {
    it('rejects unauthenticated requests to admin settings', async () => {
      const res = await request(app).get('/api/admin/settings');
      expect(res.status).toBe(401);
    });

    it('rejects regular client requests to admin settings', async () => {
      const res = await request(app)
        .get('/api/admin/settings')
        .set('Cookie', clientCookie);
      expect(res.status).toBe(403);
    });

    it('allows admin to fetch full settings', async () => {
      const res = await request(app)
        .get('/api/admin/settings')
        .set('Cookie', adminCookie);
      expect(res.status).toBe(200);
      expect(res.body.data.promotionStrategy).toBe('BEST_BENEFIT');
      expect(res.body.data.maxCoverageKm).toBe(12);
    });

    it('allows admin to update system settings with validation', async () => {
      const updatePayload = {
        deliveryBaseCost: 750,
        freeDeliveryThreshold: 6000,
        minOrderAmount: 2000,
        maxCoverageKm: 15,
        storePaused: true,
        storePausedMessage: 'Cerrado por reformas de prueba',
        promotionStrategy: 'STACKABLE',
        birthdayDiscountValue: 30,
      };

      const res = await request(app)
        .put('/api/admin/settings')
        .set('Cookie', adminCookie)
        .send(updatePayload);

      expect(res.status).toBe(200);
      expect(res.body.data.deliveryBaseCost).toBe(750);
      expect(res.body.data.storePaused).toBe(true);
      expect(res.body.data.promotionStrategy).toBe('STACKABLE');
      expect(res.body.data.birthdayDiscountValue).toBe(30);

      const publicRes = await request(app).get('/api/settings');
      expect(publicRes.body.data.deliveryBaseCost).toBe(750);
      expect(publicRes.body.data.storePaused).toBe(true);
      expect(publicRes.body.data.storePausedMessage).toBe('Cerrado por reformas de prueba');
    });

    it('rejects invalid promotionStrategy value', async () => {
      const res = await request(app)
        .put('/api/admin/settings')
        .set('Cookie', adminCookie)
        .send({ promotionStrategy: 'INVALID_STRATEGY' });

      expect(res.status).toBe(400);
    });
  });

  describe('Birthday Detection Logic (checkIsBirthday)', () => {
    it('detects when birthday is today', () => {
      const today = new Date();
      const birthDate = new Date(1995, today.getMonth(), today.getDate()).toISOString();
      expect(checkIsBirthday(birthDate, 3)).toBe(true);
    });

    it('detects when birthday is within the validity days window', () => {
      const today = new Date();
      const nearBirthday = new Date(1998, today.getMonth(), today.getDate() + 2).toISOString();
      expect(checkIsBirthday(nearBirthday, 3)).toBe(true);
    });

    it('returns false when birthday is outside the validity days window', () => {
      const today = new Date();
      const farBirthday = new Date(1992, (today.getMonth() + 6) % 12, today.getDate()).toISOString();
      expect(checkIsBirthday(farBirthday, 3)).toBe(false);
    });

    it('returns false when birthDate is undefined or invalid', () => {
      expect(checkIsBirthday(undefined)).toBe(false);
      expect(checkIsBirthday(null)).toBe(false);
      expect(checkIsBirthday('not-a-date')).toBe(false);
    });
  });

  describe('Promotion Strategy Calculation', () => {
    it('computes BEST_BENEFIT selecting only the single highest promotion', () => {
      const productPrices = new Map<string, number>([['p1', 1000]]);
      const promotionsMap = new Map();
      promotionsMap.set('p1', [{
        id: 'promo-1',
        name: '20% OFF p1',
        type: 'percentage',
        discountPercent: 20,
        target: 'product',
        isActive: true,
      }]);

      const result = computeOrderDiscount(
        [{ productId: 'p1', quantity: 2 }],
        productPrices,
        promotionsMap,
        new Set<string>(),
        'BEST_BENEFIT',
      );

      expect(result.total).toBe(400);
    });
  });
});
