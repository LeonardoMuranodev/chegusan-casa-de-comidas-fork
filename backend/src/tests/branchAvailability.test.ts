import { describe, it, expect, beforeAll } from 'vitest';
import {
  sequelize,
  Branch,
  BranchIngredient,
  BranchProduct,
  Category,
  Ingredient,
  Product,
  ProductIngredient,
} from '../models/index';
import { getBranchHasFullStock } from '../services/availability.service';

const BRANCH_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

let burgerId: string;
let burgerCompartidaId: string;
let legacyId: string;
let panId: string;
let carneId: string;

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

    // Producto legacy sin receta: sigue validando contra branch_products.
    legacyId = await createProduct('Producto legacy disponibilidad');
    await BranchProduct.update(
      { stock: 3 },
      { where: { branchId: BRANCH_ID, productId: legacyId } },
    );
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
});
