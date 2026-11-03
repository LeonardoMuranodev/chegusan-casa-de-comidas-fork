import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import {
  Branch,
  BranchIngredient,
  BranchProduct,
  BranchSchedule,
  Ingredient,
  Product,
  ProductIngredient,
  Promotion,
  PromotionProduct,
  sequelize,
} from '../models';

// Los scripts manuales son CommonJS (los ejecuta `node` desde package.json),
// por eso se cargan con `createRequire` en vez de `import`.
const require = createRequire(
  path.resolve(process.cwd(), 'src/tests/manualSeeders.test.ts'),
);
const { createBranches, deleteBranches } = require('../seeders/helpers/branches');
const { run: createMenu } = require('../seeders/manual/create-menu');
const { run: deleteMenu } = require('../seeders/manual/delete-menu');
const { run: createPromotions } = require('../seeders/manual/create-promotions');
const { run: deletePromotions } = require('../seeders/manual/delete-promotions');

// Igual que en producción: cada script manual corre dentro de una transacción.
const inTransaction = (fn: (...args: any[]) => Promise<any>) =>
  sequelize.transaction((transaction) => fn(sequelize, { transaction }));

const clearDemoData = async () => {
  await sequelize.query('DELETE FROM promotions');
  await sequelize.query('DELETE FROM product_ingredients');
  await sequelize.query('DELETE FROM branch_products');
  await sequelize.query('DELETE FROM branch_ingredients');
  await sequelize.query('DELETE FROM products');
  await sequelize.query('DELETE FROM ingredients');
  await sequelize.query('DELETE FROM branch_schedules');
  await sequelize.query('DELETE FROM branches');
};

describe('seeders manuales', () => {
  beforeEach(async () => {
    await clearDemoData();
  });

  it('createBranches crea las 3 sucursales con horarios y stock 0', async () => {
    await inTransaction(createBranches);

    expect(await Branch.count()).toBe(3);
    expect(await BranchSchedule.count()).toBe(3 * 7);
    expect(await BranchProduct.count()).toBe(0);
    expect(await BranchIngredient.count()).toBe(0);
  });

  it('createBranches es idempotente y restaura sucursales borradas', async () => {
    await inTransaction(createBranches);
    await inTransaction(createBranches);

    expect(await Branch.count()).toBe(3);
    expect(await BranchSchedule.count()).toBe(21);

    await inTransaction(deleteBranches);

    expect(await Branch.count()).toBe(0);
    expect(await Branch.count({ paranoid: false })).toBe(3);
    expect(await BranchSchedule.count()).toBe(0);

    await inTransaction(createBranches);

    expect(await Branch.count()).toBe(3);
    expect(await BranchSchedule.count()).toBe(21);
  });

  it('createMenu carga catálogo, recetas, destacados y stock demo', async () => {
    await inTransaction(createBranches);
    await inTransaction(createMenu);

    const productCount = await Product.count();
    const ingredientCount = await Ingredient.count();

    expect(ingredientCount).toBeGreaterThan(0);
    expect(productCount).toBeGreaterThan(0);
    expect(await Product.count({ where: { isFeatured: true } })).toBe(3);
    expect(await ProductIngredient.count()).toBeGreaterThan(0);
    expect(await BranchProduct.count()).toBe(3 * productCount);
    expect(await BranchIngredient.count()).toBe(3 * ingredientCount);

    // Las promos se cargan aparte.
    expect(await Promotion.count()).toBe(0);
  });

  it('createMenu es idempotente', async () => {
    await inTransaction(createBranches);
    await inTransaction(createMenu);

    const before = {
      products: await Product.count(),
      ingredients: await Ingredient.count(),
      recipes: await ProductIngredient.count(),
      branchProducts: await BranchProduct.count(),
      branchIngredients: await BranchIngredient.count(),
    };

    await inTransaction(createMenu);

    expect(await Product.count()).toBe(before.products);
    expect(await Ingredient.count()).toBe(before.ingredients);
    expect(await ProductIngredient.count()).toBe(before.recipes);
    expect(await BranchProduct.count()).toBe(before.branchProducts);
    expect(await BranchIngredient.count()).toBe(before.branchIngredients);
  });

  it('createMenu falla si no hay sucursales activas', async () => {
    await expect(inTransaction(createMenu)).rejects.toThrow(/branches:create/);
  });

  it('createPromotions crea las promos demo con sus vínculos', async () => {
    await inTransaction(createBranches);
    await inTransaction(createMenu);
    await inTransaction(createPromotions);

    expect(await Promotion.count()).toBe(3);
    expect(await PromotionProduct.count()).toBeGreaterThan(0);

    await inTransaction(createPromotions);

    expect(await Promotion.count()).toBe(3);
  });

  it('createPromotions falla si falta el menú', async () => {
    await expect(inTransaction(createPromotions)).rejects.toThrow(/menu:create/);
  });

  it('deletePromotions borra promos y vínculos pero conserva el menú', async () => {
    await inTransaction(createBranches);
    await inTransaction(createMenu);
    await inTransaction(createPromotions);

    const productCount = await Product.count();

    await inTransaction(deletePromotions);

    expect(await Promotion.count()).toBe(0);
    expect(await PromotionProduct.count()).toBe(0);
    expect(await Product.count()).toBe(productCount);
  });

  it('deleteMenu borra menú, promos y stock pero conserva sucursales', async () => {
    await inTransaction(createBranches);
    await inTransaction(createMenu);
    await inTransaction(createPromotions);

    await inTransaction(deleteMenu);

    expect(await Product.count()).toBe(0);
    expect(await Ingredient.count()).toBe(0);
    expect(await ProductIngredient.count()).toBe(0);
    expect(await BranchProduct.count()).toBe(0);
    expect(await BranchIngredient.count()).toBe(0);
    expect(await Promotion.count()).toBe(0);
    expect(await Branch.count()).toBe(3);
  });

  it('el arranque sólo ejecuta seeders base insert-only', () => {
    const seedersDir = path.resolve(process.cwd(), 'src/seeders');
    const files = readdirSync(seedersDir)
      .filter((file) => file.endsWith('.js'))
      .sort();

    expect(files).toEqual([
      '20260830000002-base-categories.js',
      '20260917090000-seed-roles.js',
      '20260917090001-demo-user.js',
      '20261015000000-seed-order-statuses.js',
    ]);
  });

  it('los seeders base respetan el orden de dependencias', () => {
    const seedersDir = path.resolve(process.cwd(), 'src/seeders');
    const files = readdirSync(seedersDir)
      .filter((file) => file.endsWith('.js'))
      .sort();

    // `demo-user` necesita que los roles ya existan.
    expect(files.indexOf('20260917090000-seed-roles.js')).toBeLessThan(
      files.indexOf('20260917090001-demo-user.js'),
    );
  });
});
