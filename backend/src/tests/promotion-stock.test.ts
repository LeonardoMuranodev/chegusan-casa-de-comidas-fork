import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  BranchProduct,
  Category,
  Product,
  Promotion,
  Role,
  User,
} from '../models/index';

const BRANCH_A_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const BRANCH_B_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const BRANCH_INACTIVE_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

let adminCookie: string;
let productInAId: string;
let productInBId: string;
let productOutOfStockId: string;
let productInactiveBranchId: string;
let productInactiveCategoryId: string;

const promotionPayload = (productIds: string[], branchId?: string) => ({
  name: `Promo ${Math.random()}`,
  type: 'off_15',
  validDays: [1, 2, 3],
  startTime: '10:00',
  endTime: '20:00',
  productIds,
  ...(branchId ? { branchId } : {}),
});

const stockOf = async (branchId: string, productId: string) => {
  const row = await BranchProduct.findOne({ where: { branchId, productId } });
  return row?.stock ?? 0;
};

describe('Stock de productos en promociones', () => {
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
    await Branch.create({
      id: BRANCH_INACTIVE_ID,
      name: 'Sucursal Cerrada',
      street: 'Av. Rivadavia',
      number: '5000',
      city: 'CABA',
      phone: '1140003000',
      imageUrl: 'http://test.com/cerrada.png',
      isActive: false,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Admin',
      last_name: 'Promos',
      email: 'admin.promos.stock@example.com',
      password,
      phone: '1111111111',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin.promos.stock@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Comidas',
      imageUrl: 'http://test.com/cat.png',
    });

    const createProduct = async (name: string) => {
      const product = await Product.create({
        name,
        description: null,
        price: 2000,
        imageUrl: 'http://test.com/producto.png',
        stock: 0,
        isAvailable: true,
        categoryId: category.id,
      });
      return product.id;
    };

    productInAId = await createProduct('Producto con stock en A');
    productInBId = await createProduct('Producto con stock en B');
    productOutOfStockId = await createProduct('Producto sin stock');
    productInactiveBranchId = await createProduct('Producto solo en sucursal inactiva');

    const inactiveCategory = await Category.create({
      name: 'Categoría inactiva promos',
      imageUrl: 'http://test.com/cat-inactiva.png',
      isActive: false,
    });
    const inactiveCategoryProduct = await Product.create({
      name: 'Producto de categoría inactiva',
      description: null,
      price: 1500,
      imageUrl: 'http://test.com/producto-inactivo.png',
      stock: 0,
      isAvailable: true,
      categoryId: inactiveCategory.id,
    });
    productInactiveCategoryId = inactiveCategoryProduct.id;

    await BranchProduct.bulkCreate([
      { branchId: BRANCH_A_ID, productId: productInAId, stock: 5, minStockAlert: 1, isAvailable: true },
      { branchId: BRANCH_B_ID, productId: productInAId, stock: 0, minStockAlert: 1, isAvailable: true },
      { branchId: BRANCH_A_ID, productId: productInBId, stock: 0, minStockAlert: 1, isAvailable: true },
      { branchId: BRANCH_B_ID, productId: productInBId, stock: 7, minStockAlert: 1, isAvailable: true },
      { branchId: BRANCH_A_ID, productId: productOutOfStockId, stock: 0, minStockAlert: 1, isAvailable: true },
      { branchId: BRANCH_B_ID, productId: productOutOfStockId, stock: 0, minStockAlert: 1, isAvailable: true },
      {
        branchId: BRANCH_INACTIVE_ID,
        productId: productInactiveBranchId,
        stock: 9,
        minStockAlert: 1,
        isAvailable: true,
      },
      {
        branchId: BRANCH_A_ID,
        productId: productInactiveCategoryId,
        stock: 8,
        minStockAlert: 1,
        isAvailable: true,
      },
    ]);
  });

  beforeEach(async () => {
    await Promotion.destroy({ where: {} });
    await BranchProduct.update(
      { stock: 5 },
      { where: { branchId: BRANCH_A_ID, productId: productInAId } },
    );
    await BranchProduct.update(
      { stock: 0 },
      { where: { branchId: BRANCH_A_ID, productId: productOutOfStockId } },
    );
    await BranchProduct.update(
      { stock: 0 },
      { where: { branchId: BRANCH_B_ID, productId: productOutOfStockId } },
    );
  });

  it('permite una promo global con stock en una sucursal cerrada', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productInAId]));

    expect(res.status).toBe(201);
    expect(res.body.data.branchId).toBeNull();
  });

  it('rechaza una promo global si todas las sucursales activas tienen stock 0', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productOutOfStockId]));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PRODUCT_OUT_OF_STOCK');
  });

  it('rechaza una promo de sucursal si el stock está en otra sucursal', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productInBId], BRANCH_A_ID));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PRODUCT_OUT_OF_STOCK');
    expect(await stockOf(BRANCH_B_ID, productInBId)).toBe(7);
  });

  it('permite una promo de sucursal cuando esa sucursal tiene stock', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productInBId], BRANCH_B_ID));

    expect(res.status).toBe(201);
    expect(res.body.data.branchId).toBe(BRANCH_B_ID);
  });

  it('vuelve a permitir la promo cuando el producto recupera stock', async () => {
    await BranchProduct.update(
      { stock: 3 },
      { where: { branchId: BRANCH_A_ID, productId: productOutOfStockId } },
    );

    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productOutOfStockId], BRANCH_A_ID));

    expect(res.status).toBe(201);
  });

  it('revalida el stock al editar una promoción existente', async () => {
    const created = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productInAId]));

    expect(created.status).toBe(201);

    await BranchProduct.update(
      { stock: 0 },
      { where: { branchId: BRANCH_A_ID, productId: productInAId } },
    );

    const rejected = await request(app)
      .patch(`/api/admin/promotions/${created.body.data.id}`)
      .set('Cookie', adminCookie)
      .send({ productIds: [productInAId] });

    expect(rejected.status).toBe(400);
    expect(rejected.body.error.code).toBe('PRODUCT_OUT_OF_STOCK');

    await BranchProduct.update(
      { stock: 4 },
      { where: { branchId: BRANCH_A_ID, productId: productInAId } },
    );

    const accepted = await request(app)
      .patch(`/api/admin/promotions/${created.body.data.id}`)
      .set('Cookie', adminCookie)
      .send({ productIds: [productInAId] });

    expect(accepted.status).toBe(200);
  });

  it('ignora el stock de sucursales inactivas en promociones globales', async () => {
    const res = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send(promotionPayload([productInactiveBranchId]));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PRODUCT_OUT_OF_STOCK');
  });

  it('expone el stock por sucursal y el máximo global en el endpoint de candidatos', async () => {
    const branchRes = await request(app)
      .get(`/api/admin/promotions/product-options?branchId=${BRANCH_B_ID}&limit=100`)
      .set('Cookie', adminCookie);

    expect(branchRes.status).toBe(200);
    const branchProducts = new Map(
      branchRes.body.data.map((product: { id: string; stock: number }) => [product.id, product.stock]),
    );
    expect(branchProducts.get(productInBId)).toBe(7);
    expect(branchProducts.get(productInAId)).toBe(0);
    expect(branchProducts.get(productOutOfStockId)).toBe(0);

    const globalRes = await request(app)
      .get('/api/admin/promotions/product-options?limit=100')
      .set('Cookie', adminCookie);

    expect(globalRes.status).toBe(200);
    const globalProducts = new Map(
      globalRes.body.data.map((product: { id: string; stock: number }) => [product.id, product.stock]),
    );
    expect(globalProducts.get(productInAId)).toBe(5);
    expect(globalProducts.get(productInBId)).toBe(7);
    expect(globalProducts.get(productOutOfStockId)).toBe(0);
    expect(globalProducts.get(productInactiveBranchId)).toBe(0);
  });

  it('expone el stock derivado de los productos de un combo en el catálogo público', async () => {
    const created = await request(app)
      .post('/api/admin/promotions')
      .set('Cookie', adminCookie)
      .send({
        name: 'Combo stock derivado',
        type: 'combo',
        validDays: [0, 1, 2, 3, 4, 5, 6],
        startTime: '00:00',
        endTime: '23:59',
        productIds: [productInAId, productInBId],
      });

    expect(created.status).toBe(201);

    const publicRes = await request(app).get('/api/promotions');
    expect(publicRes.status).toBe(200);

    const promo = publicRes.body.data.find(
      (item: { id: string }) => item.id === created.body.data.id,
    );
    expect(promo).toBeTruthy();

    const stocks = new Map(
      (promo.products as { id: string; stock: number }[]).map((product) => [
        product.id,
        product.stock,
      ]),
    );
    // productInA tiene 5 en A y 0 en B; productInB tiene 0 en A y 7 en B.
    // El combo global debe mostrar el máximo por sucursal, no products.stock (0).
    expect(stocks.get(productInAId)).toBe(5);
    expect(stocks.get(productInBId)).toBe(7);
  });

  it('excluye productos de categorías inactivas del selector de promociones', async () => {
    const branchRes = await request(app)
      .get(`/api/admin/promotions/product-options?branchId=${BRANCH_A_ID}&limit=100`)
      .set('Cookie', adminCookie);

    expect(branchRes.status).toBe(200);
    expect(
      branchRes.body.data.some(
        (product: { id: string }) => product.id === productInactiveCategoryId,
      ),
    ).toBe(false);
    expect(branchRes.body.pagination.total).toBe(4);

    const globalRes = await request(app)
      .get('/api/admin/promotions/product-options?limit=100')
      .set('Cookie', adminCookie);

    expect(globalRes.status).toBe(200);
    expect(
      globalRes.body.data.some(
        (product: { id: string }) => product.id === productInactiveCategoryId,
      ),
    ).toBe(false);
    expect(globalRes.body.pagination.total).toBe(4);
  });
});
