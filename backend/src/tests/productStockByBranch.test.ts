import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  BranchProduct,
  Category,
  Product,
  Role,
  User,
} from '../models/index';

const BRANCH_A_ID = '11111111-1111-1111-1111-111111111111';
const BRANCH_B_ID = '22222222-2222-2222-2222-222222222222';

let adminCookie: string;
let regionalCookie: string;
let categoryId: string;
let pizzaId: string;
let sodaId: string;
let juiceId: string;
let waterId: string;

const names = (body: { data: Array<{ name: string }> }) =>
  body.data.map((row) => row.name).sort();

const listProducts = (
  query: Record<string, string | number | boolean>,
  cookie?: string,
) => {
  const request_ = request(app).get('/api/products').query(query);
  return cookie ? request_.set('Cookie', cookie) : request_;
};

describe('GET /api/products filtrado por sucursal', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_A_ID,
      name: 'Sucursal A',
      street: 'Av. A',
      number: '100',
      city: 'CABA',
      phone: '1140001000',
      imageUrl: 'http://test.com/a.png',
      isActive: true,
    });
    await Branch.create({
      id: BRANCH_B_ID,
      name: 'Sucursal B',
      street: 'Av. B',
      number: '200',
      city: 'CABA',
      phone: '1140002000',
      imageUrl: 'http://test.com/b.png',
      isActive: true,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Admin',
      last_name: 'Stock',
      email: 'admin.stock.branch@example.com',
      password,
      phone: '1100000001',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'admin.stock.branch@example.com',
      password: 'Password123!',
    });
    adminCookie = login.headers['set-cookie'][0];

    const regionalRole = await Role.create({ name: 'administrador regional' });
    const regional = await User.create({
      first_name: 'Regional',
      last_name: 'Stock',
      email: 'regional.stock.branch@example.com',
      password,
      phone: '1100000002',
      isActive: true,
      roleId: regionalRole.id,
      branchId: BRANCH_A_ID,
    });
    await Branch.update(
      { regionalAdminId: regional.id },
      { where: { id: BRANCH_A_ID } },
    );
    const regionalLogin = await request(app).post('/api/auth/login').send({
      email: 'regional.stock.branch@example.com',
      password: 'Password123!',
    });
    regionalCookie = regionalLogin.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Comidas',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const createProduct = async (name: string) => {
      const product = await Product.create({
        name,
        description: null,
        price: 1000,
        imageUrl: 'http://test.com/p.png',
        stock: 0,
        isAvailable: true,
        categoryId,
      });
      return product.id;
    };

    pizzaId = await createProduct('Pizza');
    sodaId = await createProduct('Gaseosa');
    juiceId = await createProduct('Jugo');
    waterId = await createProduct('Agua');

    // Sin recetas, computeUnits cae al stock de branch_products.
    await BranchProduct.bulkCreate([
      // Pizza: agotada en A, con stock en B.
      { branchId: BRANCH_A_ID, productId: pizzaId, stock: 0, minStockAlert: 5, isAvailable: true },
      { branchId: BRANCH_B_ID, productId: pizzaId, stock: 20, minStockAlert: 5, isAvailable: true },
      // Gaseosa: stock en A, casi agotada en B.
      { branchId: BRANCH_A_ID, productId: sodaId, stock: 20, minStockAlert: 5, isAvailable: true },
      { branchId: BRANCH_B_ID, productId: sodaId, stock: 2, minStockAlert: 5, isAvailable: true },
      // Jugo: agotado en ambas.
      { branchId: BRANCH_A_ID, productId: juiceId, stock: 0, minStockAlert: 5, isAvailable: true },
      { branchId: BRANCH_B_ID, productId: juiceId, stock: 0, minStockAlert: 5, isAvailable: true },
      // Agua: sólo se vende en B.
      { branchId: BRANCH_B_ID, productId: waterId, stock: 5, minStockAlert: 5, isAvailable: true },
    ]);
  });

  it('sin branchId mantiene el máximo global entre sucursales', async () => {
    const response = await listProducts({ outOfStock: true }, adminCookie);

    expect(response.status).toBe(200);
    // Pizza tiene 0 en A pero 20 en B: no es "sin stock" a nivel global.
    expect(names(response.body)).toEqual(['Jugo']);
  });

  it('con branchId usa el stock de esa sucursal', async () => {
    const response = await listProducts(
      { branchId: BRANCH_A_ID, outOfStock: true },
      adminCookie,
    );

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual(['Jugo', 'Pizza']);
  });

  it('restringe el universo a los productos asignados a la sucursal', async () => {
    const response = await listProducts({ branchId: BRANCH_A_ID }, adminCookie);

    expect(response.status).toBe(200);
    // Agua sólo está asignada a B: no aparece en el reporte de A.
    expect(names(response.body)).toEqual(['Gaseosa', 'Jugo', 'Pizza']);
  });

  it('aplica stockMax sobre las unidades de la sucursal', async () => {
    const response = await listProducts(
      { branchId: BRANCH_A_ID, stockMax: 10 },
      adminCookie,
    );

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual(['Jugo', 'Pizza']);
  });

  it('en la sucursal B el mismo umbral deja afuera a la pizza', async () => {
    const response = await listProducts(
      { branchId: BRANCH_B_ID, stockMax: 10 },
      adminCookie,
    );

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual(['Agua', 'Gaseosa', 'Jugo']);
  });

  it('fuerza la sucursal del administrador regional en el listado', async () => {
    const response = await listProducts({ search: 'Pizza' }, regionalCookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ name: 'Pizza', stock: 0 });
  });

  it('rechaza consultar otra sucursal como administrador regional', async () => {
    const response = await listProducts(
      { branchId: BRANCH_B_ID },
      regionalCookie,
    );

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('BRANCH_SCOPE_FORBIDDEN');
  });

  it('limita el detalle del producto a la sucursal del regional', async () => {
    const response = await request(app)
      .get(`/api/products/${pizzaId}`)
      .set('Cookie', regionalCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.stock).toBe(0);
    expect(response.body.data.branchProducts).toHaveLength(1);
    expect(response.body.data.branchProducts[0]).toMatchObject({
      branchId: BRANCH_A_ID,
      stock: 0,
    });
  });

  it('devuelve 404 si la sucursal no existe', async () => {
    const response = await listProducts(
      { branchId: '99999999-9999-9999-9999-999999999999' },
      adminCookie,
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('BRANCH_NOT_FOUND');
  });
});
