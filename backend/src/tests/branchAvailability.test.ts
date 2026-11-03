import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  BranchIngredient,
  BranchProduct,
  BranchSchedule,
  Category,
  Ingredient,
  Product,
  ProductIngredient,
  ProductOption,
  Role,
  User,
} from '../models/index';
import {
  getBranchAvailabilityMap,
  getBranchHasFullStock,
} from '../services/availability.service';

const BRANCH_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

let adminCookie: string;
let burgerId: string;
let burgerCompartidaId: string;
let legacyId: string;
let panId: string;
let carneId: string;
let baconId: string;
let extraBaconId: string;

const setIngredientStock = async (ingredientId: string, stock: number) => {
  await BranchIngredient.update({ stock }, { where: { branchId: BRANCH_ID, ingredientId } });
};

describe('Disponibilidad de sucursal para un carrito', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Disponibilidad',
      street: 'Av. Disponibilidad',
      number: '100',
      city: 'CABA',
      phone: '1150000099',
      imageUrl: 'http://test.com/disponibilidad.png',
      latitude: -34.6,
      longitude: -58.4,
      isActive: true,
    });

    const category = await Category.create({
      name: 'Disponibilidad Test',
      imageUrl: 'http://test.com/cat.png',
    });

    const pan = await Ingredient.create({ name: 'Pan disponibilidad', unit: 'pan' });
    panId = pan.id;
    const carne = await Ingredient.create({ name: 'Carne disponibilidad', unit: 'medallón' });
    carneId = carne.id;
    // Ingrediente que no está en la receta: sólo se consume como extra.
    const bacon = await Ingredient.create({ name: 'Bacon disponibilidad', unit: 'feta' });
    baconId = bacon.id;

    await BranchIngredient.bulkCreate([
      {
        branchId: BRANCH_ID,
        ingredientId: panId,
        stock: 10,
        minStockAlert: 5,
        isAvailable: true,
      },
      {
        branchId: BRANCH_ID,
        ingredientId: carneId,
        stock: 10,
        minStockAlert: 5,
        isAvailable: true,
      },
      {
        branchId: BRANCH_ID,
        ingredientId: baconId,
        stock: 1,
        minStockAlert: 5,
        isAvailable: true,
      },
    ]);

    const createProduct = async (name: string) => {
      const product = await Product.create({
        name,
        price: 1000,
        imageUrl: 'http://test.com/producto.png',
        stock: 0,
        isAvailable: true,
        categoryId: category.id,
      });
      await BranchProduct.create({
        branchId: BRANCH_ID,
        productId: product.id,
        stock: 0,
        minStockAlert: 5,
        isAvailable: true,
      });
      return product.id;
    };

    // Dos productos distintos que comparten el pan.
    burgerId = await createProduct('Burger disponibilidad A');
    burgerCompartidaId = await createProduct('Burger disponibilidad B');

    await ProductIngredient.bulkCreate([
      { productId: burgerId, ingredientId: panId, quantity: 1, sortOrder: 0 },
      { productId: burgerId, ingredientId: carneId, quantity: 1, sortOrder: 1 },
      { productId: burgerCompartidaId, ingredientId: panId, quantity: 1, sortOrder: 0 },
    ]);

    const extraBacon = await ProductOption.create({
      productId: burgerId,
      type: 'extra',
      name: 'Bacon extra disponibilidad',
      priceDelta: 700,
      isAvailable: true,
      sortOrder: 0,
      ingredientId: baconId,
      quantityDelta: 1,
    });
    extraBaconId = extraBacon.id;

    // Producto legacy sin receta: sigue validando contra branch_products.
    legacyId = await createProduct('Producto legacy disponibilidad');
    await BranchProduct.update(
      { stock: 3 },
      { where: { branchId: BRANCH_ID, productId: legacyId } },
    );

    // La sucursal sólo atiende un día distinto al actual, así queda cerrada
    // ahora de forma determinística. Sirve para verificar que el admin igual
    // vea el stock y el público no.
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Argentina/Buenos_Aires',
      weekday: 'short',
    }).format(new Date());
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const today = weekdayMap[weekday] ?? 0;
    await BranchSchedule.create({
      branchId: BRANCH_ID,
      dayOfWeek: (today + 3) % 7,
      openingTime: '00:00',
      closingTime: '23:59',
    });

    const adminRole = await Role.create({ name: 'administrador' });
    const password = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Admin',
      last_name: 'Disponibilidad',
      email: 'admin.disponibilidad@example.com',
      password,
      phone: '1150000098',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_ID,
    });
    const login = await request(app).post('/api/auth/login').send({
      email: 'admin.disponibilidad@example.com',
      password: 'Password123!',
    });
    adminCookie = login.headers['set-cookie'][0];
  });

  it('suma el consumo compartido de ingredientes entre productos del carrito', async () => {
    await setIngredientStock(panId, 10);
    await setIngredientStock(carneId, 10);

    // 6 + 6 = 12 panes para un stock de 10: cada producto por separado entra,
    // pero juntos no alcanzan.
    const noAlcanza = await getBranchHasFullStock(BRANCH_ID, [
      { productId: burgerId, quantity: 6 },
      { productId: burgerCompartidaId, quantity: 6 },
    ]);
    expect(noAlcanza).toBe(false);

    // 5 + 5 = 10 panes: justo en el límite.
    const alcanza = await getBranchHasFullStock(BRANCH_ID, [
      { productId: burgerId, quantity: 5 },
      { productId: burgerCompartidaId, quantity: 5 },
    ]);
    expect(alcanza).toBe(true);
  });

  it('respeta el ingrediente limitante de cada producto', async () => {
    await setIngredientStock(panId, 10);
    await setIngredientStock(carneId, 4);

    // La carne limita a 4 unidades de la burger A aunque haya 10 panes.
    expect(
      await getBranchHasFullStock(BRANCH_ID, [{ productId: burgerId, quantity: 4 }]),
    ).toBe(true);
    expect(
      await getBranchHasFullStock(BRANCH_ID, [{ productId: burgerId, quantity: 5 }]),
    ).toBe(false);
  });

  it('mantiene el stock legacy de branch_products para productos sin receta', async () => {
    expect(
      await getBranchHasFullStock(BRANCH_ID, [{ productId: legacyId, quantity: 3 }]),
    ).toBe(true);
    expect(
      await getBranchHasFullStock(BRANCH_ID, [{ productId: legacyId, quantity: 4 }]),
    ).toBe(false);
  });

  it('considera los extras fuera de la receta al elegir sucursal', async () => {
    await setIngredientStock(panId, 10);
    await setIngredientStock(carneId, 10);
    await BranchIngredient.update(
      { stock: 1 },
      { where: { branchId: BRANCH_ID, ingredientId: baconId } },
    );

    // Con 1 unidad de bacon, una hamburguesa con extra entra y dos no.
    expect(
      await getBranchHasFullStock(BRANCH_ID, [
        { productId: burgerId, quantity: 1, optionIds: [extraBaconId] },
      ]),
    ).toBe(true);
    expect(
      await getBranchHasFullStock(BRANCH_ID, [
        { productId: burgerId, quantity: 2, optionIds: [extraBaconId] },
      ]),
    ).toBe(false);
  });

  it('no ofrece la sucursal cuando la receta usa un ingrediente inactivo', async () => {
    await setIngredientStock(panId, 10);
    await setIngredientStock(carneId, 10);
    await Ingredient.update({ isActive: false }, { where: { id: carneId } });

    try {
      expect(
        await getBranchHasFullStock(BRANCH_ID, [{ productId: burgerId, quantity: 1 }]),
      ).toBe(false);

      const map = await getBranchAvailabilityMap(BRANCH_ID, [burgerId, burgerCompartidaId]);
      expect(map.get(burgerId)).toBe(0);
      // El producto que no usa la carne sigue disponible.
      expect(map.get(burgerCompartidaId)).toBe(10);
    } finally {
      await Ingredient.update({ isActive: true }, { where: { id: carneId } });
    }
  });

  it('no ofrece la sucursal cuando un extra usa un ingrediente inactivo', async () => {
    await setIngredientStock(panId, 10);
    await setIngredientStock(carneId, 10);
    await BranchIngredient.update(
      { stock: 10 },
      { where: { branchId: BRANCH_ID, ingredientId: baconId } },
    );
    await Ingredient.update({ isActive: false }, { where: { id: baconId } });

    try {
      expect(
        await getBranchHasFullStock(BRANCH_ID, [
          { productId: burgerId, quantity: 1, optionIds: [extraBaconId] },
        ]),
      ).toBe(false);
      // Sin el extra, la sucursal sí puede preparar la hamburguesa.
      expect(
        await getBranchHasFullStock(BRANCH_ID, [{ productId: burgerId, quantity: 1 }]),
      ).toBe(true);
    } finally {
      await Ingredient.update({ isActive: true }, { where: { id: baconId } });
    }
  });

  it('el admin ve stock con la sucursal cerrada y el público no', async () => {
    await setIngredientStock(panId, 10);
    await setIngredientStock(carneId, 10);

    const publicList = await request(app).get('/api/products?limit=100');
    expect(publicList.status).toBe(200);
    expect(
      publicList.body.data.find((product: { id: string }) => product.id === burgerId)?.stock,
    ).toBe(0);

    const adminList = await request(app)
      .get('/api/products?limit=100')
      .set('Cookie', adminCookie);
    expect(adminList.status).toBe(200);
    expect(
      adminList.body.data.find((product: { id: string }) => product.id === burgerId)?.stock,
    ).toBe(10);

    const publicDetail = await request(app).get(`/api/products/${burgerId}`);
    expect(publicDetail.body.data.stock).toBe(0);

    const adminDetail = await request(app)
      .get(`/api/products/${burgerId}`)
      .set('Cookie', adminCookie);
    expect(adminDetail.body.data.stock).toBe(10);
  });
});
