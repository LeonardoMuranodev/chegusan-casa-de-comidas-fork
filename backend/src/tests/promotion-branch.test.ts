import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { sequelize, Branch, BranchProduct, Category, Product, Promotion, Role, User } from '../models/index';
import { buildProductPromotionsMap } from '../services/promotion.service';

const BRANCH_A_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const BRANCH_B_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

let adminCookie: string;
let regionalCookie: string;
let categoryId: string;
let productId: string;

const basePromotion = () => ({
  name: 'Promo de prueba',
  type: 'off_15',
  validDays: [1, 2, 3],
  startTime: '10:00',
  endTime: '20:00',
  productIds: [productId],
});

describe('Promociones por sucursal', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_A_ID,
      name: 'Sucursal Centro',
      street: 'Av. Corrientes',
      number: '1000',
      city: 'CABA',
      phone: '1140001000',
      imageUrl: 'http://test.com/centro.png',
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
      isActive: true,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Admin',
      last_name: 'Promos',
      email: 'admin.promos@example.com',
      password,
      phone: '1111111111',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin.promos@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const regionalRole = await Role.create({ name: 'administrador regional' });
    const regional = await User.create({
      first_name: 'Regional',
      last_name: 'Promos',
      email: 'regional.promos@example.com',
      password,
      phone: '1111111112',
      active: true,
      roleId: regionalRole.id,
      branchId: BRANCH_A_ID,
    });
    await Branch.update({ regionalAdminId: regional.id }, { where: { id: BRANCH_A_ID } });

    const regionalLogin = await request(app).post('/api/auth/login').send({
      email: 'regional.promos@example.com',
      password: 'Password123!',
    });
    regionalCookie = regionalLogin.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Comidas',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const product = await Product.create({
      name: 'Pizza Especial',
      description: 'Queso y jamón',
      price: 2000,
      imageUrl: 'http://test.com/pizza.png',
      stock: 50,
      isAvailable: true,
      categoryId,
    });
    productId = product.id;
    await BranchProduct.bulkCreate([
      { branchId: BRANCH_A_ID, productId, stock: 50, isAvailable: true },
      { branchId: BRANCH_B_ID, productId, stock: 50, isAvailable: true },
    ]);
  });

  beforeEach(async () => {
    await Promotion.destroy({ where: {} });
  });

  it('crea una promoción global cuando no se envía branchId', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(basePromotion());

    expect(res.status).toBe(201);
    expect(res.body.data.branchId).toBeNull();
    expect(res.body.data.branch).toBeNull();
  });

  it('crea una promoción asignada a una sucursal', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), branchId: BRANCH_A_ID });

    expect(res.status).toBe(201);
    expect(res.body.data.branchId).toBe(BRANCH_A_ID);
    expect(res.body.data.branch?.name).toBe('Sucursal Centro');
  });

  it('rechaza una sucursal inexistente con 400', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({
        ...basePromotion(),
        branchId: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      });

    expect(res.status).toBe(400);
  });

  it('filtra el listado por sucursal', async () => {
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), name: 'Promo A', branchId: BRANCH_A_ID });
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), name: 'Promo B', branchId: BRANCH_B_ID });
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), name: 'Promo Global' });

    const res = await request(app)
      .get(`/api/admin/promotions?branchId=${BRANCH_A_ID}`)
      .set('Cookie', adminCookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Promo A');
  });

  it('el regional solo ve promociones globales y de su sucursal', async () => {
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), name: 'Promo A', branchId: BRANCH_A_ID });
    const promoB = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), name: 'Promo B', branchId: BRANCH_B_ID });
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), name: 'Promo Global' });

    const list = await request(app)
      .get('/api/admin/promotions')
      .set('Cookie', regionalCookie);

    expect(list.status).toBe(200);
    expect(list.body.data.map((promotion: { name: string }) => promotion.name).sort()).toEqual([
      'Promo A',
      'Promo Global',
    ]);

    const otherBranch = await request(app)
      .get(`/api/admin/promotions/${promoB.body.data.id}`)
      .set('Cookie', regionalCookie);

    expect(otherBranch.status).toBe(404);
    expect(otherBranch.body.error.code).toBe('PROMOTION_NOT_FOUND');

    const create = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', regionalCookie)
      .send({ ...basePromotion(), branchId: BRANCH_A_ID });

    expect(create.status).toBe(403);
  });

  it('aplica solo promociones globales y de la sucursal del pedido', async () => {
    const allDay = { validDays: [0, 1, 2, 3, 4, 5, 6], startTime: '00:00', endTime: '23:59' };
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), ...allDay, name: 'Promo A', branchId: BRANCH_A_ID });
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), ...allDay, name: 'Promo B', branchId: BRANCH_B_ID });
    await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), ...allDay, name: 'Promo Global' });

    const mapA = await buildProductPromotionsMap(new Date(), BRANCH_A_ID);
    const namesA = (mapA.get(productId) ?? []).map((promotion) => promotion.name).sort();

    expect(namesA).toEqual(['Promo A', 'Promo Global']);
  });

  it('permite volver una promoción a global (branchId: null)', async () => {
    const created = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({ ...basePromotion(), branchId: BRANCH_A_ID });

    const id = created.body.data.id;

    const res = await request(app)
      .patch(`/api/admin/promotions/${id}`)
      .set('Cookie', adminCookie)
      .send({ branchId: null });

    expect(res.status).toBe(200);
    expect(res.body.data.branchId).toBeNull();
  });
});
