import { describe, it, expect, beforeAll } from 'vitest';
import request, { type Test } from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  BranchIngredient,
  BranchProduct,
  Category,
  Ingredient,
  Order,
  OrderDetail,
  OrderDetailIngredient,
  Product,
  ProductIngredient,
  ProductOption,
  Role,
  SystemSetting,
  User,
} from '../models/index';
import { DEFAULT_SETTINGS } from '../services/settings.service';

const BRANCH_A_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const BRANCH_B_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

let clientCookie: string;
let adminCookie: string;

let burgerId: string;
let soloAId: string;
let legacyId: string;

let panId: string;
let carneId: string;
let quesoId: string;
let cebollaId: string;
let baconId: string;

let extraQuesoId: string;
let removeCebollaId: string;
let extraBaconId: string;

const auth = (req: Test, cookie: string) => req.set('Cookie', cookie);

const setStock = async (branchId: string, ingredientId: string, stock: number) => {
  await BranchIngredient.update({ stock }, { where: { branchId, ingredientId } });
};

const resetIngredientStock = async (stock = 10) => {
  for (const ingredientId of [panId, carneId, quesoId, cebollaId, baconId]) {
    await setStock(BRANCH_A_ID, ingredientId, stock);
  }
};

const ingredientStock = async (ingredientId: string) => {
  const row = await BranchIngredient.findOne({
    where: { branchId: BRANCH_A_ID, ingredientId },
  });
  return row?.stock;
};

const placeOrder = (
  items: { productId: string; quantity: number; optionIds?: string[] }[],
  branchId = BRANCH_A_ID,
  cookie = clientCookie,
) => auth(request(app).post('/api/orders'), cookie).send({ items, branchId });

const detailOfOrder = async (orderId: string) => {
  const detail = await OrderDetail.findOne({ where: { orderId } });
  return detail!;
};

describe('Consumo de ingredientes en pedidos', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_A_ID,
      name: 'Sucursal Pedidos A',
      street: 'Av. Pedidos',
      number: '100',
      city: 'CABA',
      phone: '1150000001',
      imageUrl: 'http://test.com/a.png',
      latitude: -34.6,
      longitude: -58.4,
      isActive: true,
    });
    await Branch.create({
      id: BRANCH_B_ID,
      name: 'Sucursal Pedidos B',
      street: 'Av. Pedidos',
      number: '200',
      city: 'CABA',
      phone: '1150000002',
      imageUrl: 'http://test.com/b.png',
      latitude: -34.7,
      longitude: -58.5,
      isActive: true,
    });

    await SystemSetting.create({
      id: 1,
      ...DEFAULT_SETTINGS,
      minOrderAmount: 0,
      maxOrderAmount: 1000000,
      maxItemsPerOrder: 100,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const clientRole = await Role.create({ name: 'usuario' });
    const adminRole = await Role.create({ name: 'administrador' });

    await User.create({
      first_name: 'Client',
      last_name: 'Pedidos',
      email: 'client.pedidos@example.com',
      password,
      phone: '1122222222',
      active: true,
      roleId: clientRole.id,
      branchId: BRANCH_A_ID,
    });
    await User.create({
      first_name: 'Admin',
      last_name: 'Pedidos',
      email: 'admin.pedidos@example.com',
      password,
      phone: '1122222223',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    const clientLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'client.pedidos@example.com', password: 'Password123!' });
    clientCookie = clientLogin.headers['set-cookie'][0];

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.pedidos@example.com', password: 'Password123!' });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Pedidos Test',
      imageUrl: 'http://test.com/cat.png',
    });

    const createIngredient = async (name: string, unit: string) => {
      const ingredient = await Ingredient.create({ name, unit });
      await BranchIngredient.create({
        branchId: BRANCH_A_ID,
        ingredientId: ingredient.id,
        stock: 10,
        minStockAlert: 5,
        isAvailable: true,
      });
      return ingredient.id;
    };

    panId = await createIngredient('Pan pedidos test', 'pan');
    carneId = await createIngredient('Carne pedidos test', 'medallón');
    quesoId = await createIngredient('Queso pedidos test', 'feta');
    cebollaId = await createIngredient('Cebolla pedidos test', 'unidad');
    // Ingrediente que NO forma parte de la receta: solo se consume como extra.
    baconId = await createIngredient('Bacon pedidos test', 'feta');

    const burger = await Product.create({
      name: 'Burger pedidos',
      price: 1000,
      imageUrl: 'http://test.com/burger.png',
      stock: 0,
      isAvailable: true,
      categoryId: category.id,
    });
    burgerId = burger.id;
    await ProductIngredient.bulkCreate([
      { productId: burgerId, ingredientId: panId, quantity: 1, sortOrder: 0 },
      { productId: burgerId, ingredientId: carneId, quantity: 2, sortOrder: 1 },
      { productId: burgerId, ingredientId: quesoId, quantity: 1, sortOrder: 2 },
      { productId: burgerId, ingredientId: cebollaId, quantity: 1, sortOrder: 3 },
    ]);
    await BranchProduct.create({
      branchId: BRANCH_A_ID,
      productId: burgerId,
      stock: 0,
      minStockAlert: 5,
      isAvailable: true,
    });

    const soloA = await Product.create({
      name: 'Burger sólo sucursal A',
      price: 1000,
      imageUrl: 'http://test.com/soloa.png',
      stock: 0,
      isAvailable: true,
      categoryId: category.id,
    });
    soloAId = soloA.id;
    await ProductIngredient.create({
      productId: soloAId,
      ingredientId: panId,
      quantity: 1,
      sortOrder: 0,
    });
    await BranchProduct.create({
      branchId: BRANCH_A_ID,
      productId: soloAId,
      stock: 0,
      minStockAlert: 5,
      isAvailable: true,
    });

    // Producto legacy sin receta: sigue usando el stock de branch_products.
    const legacy = await Product.create({
      name: 'Producto legacy pedidos',
      price: 1000,
      imageUrl: 'http://test.com/legacy.png',
      stock: 10,
      isAvailable: true,
      categoryId: category.id,
    });
    legacyId = legacy.id;
    await BranchProduct.create({
      branchId: BRANCH_A_ID,
      productId: legacyId,
      stock: 10,
      minStockAlert: 5,
      isAvailable: true,
    });

    const extra = await ProductOption.create({
      productId: burgerId,
      type: 'extra',
      name: 'Queso extra',
      priceDelta: 500,
      isAvailable: true,
      sortOrder: 0,
      ingredientId: quesoId,
      quantityDelta: 1,
    });
    extraQuesoId = extra.id;

    const remove = await ProductOption.create({
      productId: burgerId,
      type: 'remove',
      name: 'Sin cebolla',
      priceDelta: 0,
      isAvailable: true,
      sortOrder: 1,
      ingredientId: cebollaId,
      quantityDelta: -1,
    });
    removeCebollaId = remove.id;

    // Extra sobre un ingrediente que la receta no incluye.
    const extraBacon = await ProductOption.create({
      productId: burgerId,
      type: 'extra',
      name: 'Bacon extra',
      priceDelta: 700,
      isAvailable: true,
      sortOrder: 2,
      ingredientId: baconId,
      quantityDelta: 1,
    });
    extraBaconId = extraBacon.id;
  });

  it('descuenta los ingredientes de la receta y guarda el snapshot', async () => {
    await resetIngredientStock();

    const res = await placeOrder([{ productId: burgerId, quantity: 1 }]);
    expect(res.status).toBe(201);

    expect(await ingredientStock(panId)).toBe(9);
    expect(await ingredientStock(carneId)).toBe(8);
    expect(await ingredientStock(quesoId)).toBe(9);
    expect(await ingredientStock(cebollaId)).toBe(9);

    const detail = await detailOfOrder(res.body.data.id);
    const snapshot = await OrderDetailIngredient.findAll({
      where: { orderDetailId: detail.id },
    });
    expect(snapshot).toHaveLength(4);
    const quantities = new Map(
      snapshot.map((row) => [row.ingredientId, row.quantity]),
    );
    expect(quantities.get(carneId)).toBe(2);
    expect(quantities.get(panId)).toBe(1);
  });

  it('aplica extras y remociones al consumo de ingredientes', async () => {
    const res = await placeOrder([
      {
        productId: burgerId,
        quantity: 2,
        optionIds: [extraQuesoId, removeCebollaId],
      },
    ]);
    expect(res.status).toBe(201);

    // Estado previo: pan 9, carne 8, queso 9, cebolla 9.
    expect(await ingredientStock(panId)).toBe(7);
    expect(await ingredientStock(carneId)).toBe(4);
    expect(await ingredientStock(quesoId)).toBe(5); // (1 + 1 extra) * 2
    expect(await ingredientStock(cebollaId)).toBe(9); // 1 - 1 => no consume

    const detail = await detailOfOrder(res.body.data.id);
    const snapshot = await OrderDetailIngredient.findAll({
      where: { orderDetailId: detail.id },
    });
    expect(snapshot).toHaveLength(3);
    expect(snapshot.some((row) => row.ingredientId === cebollaId)).toBe(false);
  });

  it('descuenta un extra cuyo ingrediente no está en la receta y lo restituye al cancelar', async () => {
    await resetIngredientStock();

    const created = await placeOrder([
      { productId: burgerId, quantity: 2, optionIds: [extraBaconId] },
    ]);
    expect(created.status).toBe(201);

    // La receta descuenta lo suyo; el bacon (fuera de la receta) descuenta 2.
    expect(await ingredientStock(panId)).toBe(8);
    expect(await ingredientStock(baconId)).toBe(8);

    const detail = await detailOfOrder(created.body.data.id);
    const snapshot = await OrderDetailIngredient.findAll({
      where: { orderDetailId: detail.id },
    });
    const quantities = new Map(
      snapshot.map((row) => [row.ingredientId, row.quantity]),
    );
    expect(quantities.get(baconId)).toBe(2);

    const cancelled = await auth(
      request(app)
        .patch(`/api/orders/${created.body.data.id}/cancel`)
        .send({ reason: 'Motivo de cancelación de prueba' }),
      clientCookie,
    );
    expect(cancelled.status).toBe(200);
    expect(await ingredientStock(baconId)).toBe(10);
  });

  it('rechaza un extra cuyo ingrediente está inactivo', async () => {
    await resetIngredientStock();
    await Ingredient.update({ isActive: false }, { where: { id: baconId } });

    try {
      const res = await placeOrder([
        { productId: burgerId, quantity: 1, optionIds: [extraBaconId] },
      ]);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INGREDIENT_INACTIVE');
    } finally {
      await Ingredient.update({ isActive: true }, { where: { id: baconId } });
    }
  });

  it('rechaza el pedido cuando la receta usa un ingrediente inactivo', async () => {
    await resetIngredientStock();
    await Ingredient.update({ isActive: false }, { where: { id: carneId } });

    try {
      const ordersBefore = await Order.count();
      const res = await placeOrder([{ productId: burgerId, quantity: 1 }]);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INGREDIENT_INACTIVE');
      expect(await Order.count()).toBe(ordersBefore);
      expect(await ingredientStock(carneId)).toBe(10);
    } finally {
      await Ingredient.update({ isActive: true }, { where: { id: carneId } });
    }
  });

  it('rechaza el pedido cuando no alcanza el stock de un ingrediente', async () => {
    await setStock(BRANCH_A_ID, carneId, 1);
    const ordersBefore = await Order.count();

    const res = await placeOrder([{ productId: burgerId, quantity: 1 }]);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INGREDIENT_OUT_OF_STOCK');
    expect(await Order.count()).toBe(ordersBefore);
    expect(await ingredientStock(carneId)).toBe(1);
  });

  it('rechaza un producto que no está asignado a la sucursal', async () => {
    await resetIngredientStock();

    const res = await placeOrder(
      [{ productId: soloAId, quantity: 1 }],
      BRANCH_B_ID,
    );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PRODUCT_UNAVAILABLE_IN_BRANCH');
  });

  it('restituye el stock de ingredientes al cancelar el pedido', async () => {
    await resetIngredientStock();

    const created = await placeOrder([
      { productId: burgerId, quantity: 2, optionIds: [extraQuesoId] },
    ]);
    expect(created.status).toBe(201);

    expect(await ingredientStock(panId)).toBe(8);
    expect(await ingredientStock(carneId)).toBe(6);
    expect(await ingredientStock(quesoId)).toBe(6);
    expect(await ingredientStock(cebollaId)).toBe(8);

    const cancelled = await auth(
      request(app)
        .patch(`/api/orders/${created.body.data.id}/cancel`)
        .send({ reason: 'Motivo de cancelación de prueba' }),
      clientCookie,
    );
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.currentStatus).toBe('Cancelado');

    expect(await ingredientStock(panId)).toBe(10);
    expect(await ingredientStock(carneId)).toBe(10);
    expect(await ingredientStock(quesoId)).toBe(10);
    expect(await ingredientStock(cebollaId)).toBe(10);
  });

  it('mantiene la restitución legacy para productos sin receta', async () => {
    const created = await placeOrder([{ productId: legacyId, quantity: 2 }]);
    expect(created.status).toBe(201);

    let bp = await BranchProduct.findOne({
      where: { branchId: BRANCH_A_ID, productId: legacyId },
    });
    let product = await Product.findByPk(legacyId);
    expect(bp?.stock).toBe(8);
    expect(product?.stock).toBe(8);

    const detail = await detailOfOrder(created.body.data.id);
    expect(
      await OrderDetailIngredient.count({ where: { orderDetailId: detail.id } }),
    ).toBe(0);

    const cancelled = await auth(
      request(app)
        .patch(`/api/orders/${created.body.data.id}/cancel`)
        .send({ reason: 'Motivo de cancelación de prueba' }),
      clientCookie,
    );
    expect(cancelled.status).toBe(200);

    bp = await BranchProduct.findOne({
      where: { branchId: BRANCH_A_ID, productId: legacyId },
    });
    product = await Product.findByPk(legacyId);
    expect(bp?.stock).toBe(10);
    expect(product?.stock).toBe(10);
  });
});
