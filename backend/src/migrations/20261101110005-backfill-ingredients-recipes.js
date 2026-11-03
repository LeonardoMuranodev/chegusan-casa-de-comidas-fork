'use strict';

const crypto = require('crypto');

/**
 * Backfill de la feature de ingredientes:
 *  1. Crea el catálogo inicial de ingredientes.
 *  2. Genera una receta para cada producto existente (por nombre/categoría).
 *  3. Garantiza filas en branch_products para todas las sucursales.
 *  4. Convierte el stock viejo de producto a stock de ingredientes:
 *       branch_ingredients[b][i] = MAX(stock_viejo(b,p) * receta[p][i])
 *     sobre los productos con stock > 0 que usan el ingrediente i.
 *
 * La conversión garantiza que ningún producto pierda disponibilidad.
 */

const INGREDIENTS = [
  { key: 'pan', name: 'Pan de hamburguesa', unit: 'pan' },
  { key: 'medallon_carne', name: 'Medallón de carne', unit: 'medallón' },
  { key: 'medallon_vegetal', name: 'Medallón vegetal', unit: 'medallón' },
  { key: 'cheddar', name: 'Cheddar', unit: 'feta' },
  { key: 'cebolla', name: 'Cebolla', unit: 'unidad' },
  { key: 'tomate', name: 'Tomate', unit: 'unidad' },
  { key: 'lechuga', name: 'Lechuga', unit: 'unidad' },
  { key: 'salsa', name: 'Salsa Chegusan', unit: 'unidad' },
  { key: 'salsa_picante', name: 'Salsa picante', unit: 'unidad' },
  { key: 'jalapeno', name: 'Jalapeño', unit: 'unidad' },
  { key: 'bacon', name: 'Bacon', unit: 'feta' },
  { key: 'papas', name: 'Porción de papas', unit: 'porción' },
  { key: 'brownie', name: 'Brownie', unit: 'unidad' },
  { key: 'helado', name: 'Bocha de helado', unit: 'unidad' },
  { key: 'flan', name: 'Flan', unit: 'unidad' },
  { key: 'caramelo', name: 'Caramelo', unit: 'unidad' },
  { key: 'coca', name: 'Botella Coca-Cola 500 ml', unit: 'botella' },
  { key: 'limon', name: 'Limón', unit: 'unidad' },
  { key: 'azucar', name: 'Azúcar', unit: 'unidad' },
  { key: 'agua', name: 'Agua', unit: 'vaso' },
  { key: 'masa_pizza', name: 'Masa de pizza', unit: 'unidad' },
  { key: 'salsa_tomate', name: 'Salsa de tomate', unit: 'unidad' },
  { key: 'mozzarella', name: 'Mozzarella', unit: 'feta' },
  { key: 'masa_empanada', name: 'Masa de empanada', unit: 'unidad' },
  { key: 'relleno_carne', name: 'Relleno de carne', unit: 'unidad' },
  { key: 'relleno_pollo', name: 'Relleno de pollo', unit: 'unidad' },
];

const ingredientId = (index) =>
  `b0000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;

const INGREDIENT_BY_KEY = new Map(
  INGREDIENTS.map((ingredient, index) => [
    ingredient.key,
    { ...ingredient, id: ingredientId(index) },
  ]),
);

const RECIPES_BY_NAME = {
  'doble chegusan': [
    ['pan', 1],
    ['medallon_carne', 2],
    ['cheddar', 1],
    ['cebolla', 1],
    ['tomate', 1],
    ['salsa', 1],
  ],
  'la criminal': [
    ['pan', 1],
    ['medallon_carne', 2],
    ['cheddar', 1],
    ['jalapeno', 2],
    ['salsa_picante', 1],
  ],
  'clasica chegusan': [
    ['pan', 1],
    ['medallon_carne', 1],
    ['cheddar', 1],
    ['lechuga', 1],
    ['tomate', 1],
    ['salsa', 1],
  ],
  'veggie chegusan': [
    ['pan', 1],
    ['medallon_vegetal', 1],
    ['cheddar', 1],
    ['lechuga', 1],
    ['tomate', 1],
  ],
  'combo barrio': [
    ['pan', 2],
    ['medallon_carne', 2],
    ['cheddar', 2],
    ['cebolla', 2],
    ['tomate', 2],
    ['papas', 1],
  ],
  'doble + papas + bebida': [
    ['pan', 1],
    ['medallon_carne', 2],
    ['cheddar', 1],
    ['cebolla', 1],
    ['tomate', 1],
    ['papas', 1],
    ['coca', 1],
  ],
  'papas chegusan': [['papas', 1]],
  'papas cheddar y bacon': [
    ['papas', 1],
    ['cheddar', 1],
    ['bacon', 1],
  ],
  'coca-cola 500ml': [['coca', 1]],
  'limonada casera': [
    ['limon', 2],
    ['azucar', 2],
    ['agua', 1],
  ],
  'brownie con helado': [
    ['brownie', 1],
    ['helado', 1],
  ],
  'flan casero': [
    ['flan', 1],
    ['caramelo', 1],
  ],
};

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const fallbackRecipe = (productName, categoryName) => {
  const name = normalize(productName);
  const category = normalize(categoryName);

  if (category === 'hamburguesas') {
    return [
      ['pan', 1],
      ['medallon_carne', 1],
      ['cheddar', 1],
      ['lechuga', 1],
      ['tomate', 1],
    ];
  }
  if (category === 'combos') {
    return [
      ['pan', 2],
      ['medallon_carne', 2],
      ['cheddar', 2],
      ['papas', 1],
    ];
  }
  if (category === 'pizzas') {
    return [
      ['masa_pizza', 1],
      ['salsa_tomate', 1],
      ['mozzarella', 1],
    ];
  }
  if (category === 'empanadas') {
    return [
      ['masa_empanada', 1],
      name.includes('pollo') ? ['relleno_pollo', 1] : ['relleno_carne', 1],
    ];
  }
  if (category === 'papas & sides') {
    const recipe = [['papas', 1]];
    if (name.includes('cheddar')) recipe.push(['cheddar', 1]);
    if (name.includes('bacon')) recipe.push(['bacon', 1]);
    return recipe;
  }
  if (category === 'bebidas') {
    if (name.includes('coca')) return [['coca', 1]];
    if (name.includes('limonada')) {
      return [
        ['limon', 2],
        ['azucar', 2],
        ['agua', 1],
      ];
    }
    return [['agua', 1]];
  }
  if (category === 'postres') {
    if (name.includes('brownie')) {
      return [
        ['brownie', 1],
        ['helado', 1],
      ];
    }
    if (name.includes('flan')) {
      return [
        ['flan', 1],
        ['caramelo', 1],
      ];
    }
    return [['azucar', 1]];
  }
  return null;
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // ── 1. Catálogo de ingredientes ──────────────────────────────────────
    await queryInterface.bulkInsert(
      'ingredients',
      INGREDIENTS.map((ingredient, index) => ({
        id: ingredientId(index),
        name: ingredient.name,
        unit: ingredient.unit,
        is_active: true,
        min_stock_alert_default: 5,
        created_at: now,
        updated_at: now,
      })),
      { ignoreDuplicates: true },
    );

    // ── 2. Productos y categorías ────────────────────────────────────────
    const [products] = await queryInterface.sequelize.query(
      'SELECT id, name, category_id, stock FROM products WHERE deleted_at IS NULL',
    );
    const [categories] = await queryInterface.sequelize.query(
      'SELECT id, name FROM categories',
    );
    const categoryById = new Map(categories.map((category) => [category.id, category.name]));

    const recipeRows = [];
    const recipeByProduct = new Map();
    const productsWithoutRecipe = [];

    for (const product of products) {
      const normalizedName = normalize(product.name);
      const recipe =
        RECIPES_BY_NAME[normalizedName] ??
        fallbackRecipe(product.name, categoryById.get(product.category_id));

      if (!recipe) {
        productsWithoutRecipe.push(product.name);
        continue;
      }

      const entries = [];
      recipe.forEach(([key, quantity], index) => {
        const ingredient = INGREDIENT_BY_KEY.get(key);
        if (!ingredient) return;
        entries.push({ ingredientId: ingredient.id, quantity });
        recipeRows.push({
          id: crypto.randomUUID(),
          product_id: product.id,
          ingredient_id: ingredient.id,
          quantity,
          sort_order: index,
          created_at: now,
          updated_at: now,
        });
      });
      recipeByProduct.set(product.id, entries);
    }

    if (recipeRows.length > 0) {
      await queryInterface.bulkInsert('product_ingredients', recipeRows, {
        ignoreDuplicates: true,
      });
    }

    if (productsWithoutRecipe.length > 0) {
      // No inventamos insumos basura: quedan sin receta (no vendibles) hasta
      // que el admin se la cargue desde el panel.
      console.warn(
        '[migración ingredientes] Productos sin receta generada:',
        productsWithoutRecipe.join(', '),
      );
    }

    // ── 3. branch_products completo ──────────────────────────────────────
    const [branches] = await queryInterface.sequelize.query(
      'SELECT id FROM branches WHERE deleted_at IS NULL',
    );
    const [existingBranchProducts] = await queryInterface.sequelize.query(
      'SELECT branch_id, product_id, stock FROM branch_products',
    );
    const existingKeys = new Set(
      existingBranchProducts.map((row) => `${row.branch_id}:${row.product_id}`),
    );

    const missingBranchProducts = [];
    for (const branch of branches) {
      for (const product of products) {
        const key = `${branch.id}:${product.id}`;
        if (existingKeys.has(key)) continue;
        missingBranchProducts.push({
          id: crypto.randomUUID(),
          branch_id: branch.id,
          product_id: product.id,
          stock: product.stock ?? 0,
          min_stock_alert: 5,
          is_available: true,
          created_at: now,
          updated_at: now,
        });
      }
    }
    if (missingBranchProducts.length > 0) {
      await queryInterface.bulkInsert('branch_products', missingBranchProducts, {
        ignoreDuplicates: true,
      });
    }

    // ── 4. Conversión de stock a ingredientes ────────────────────────────
    const [branchProducts] = await queryInterface.sequelize.query(
      'SELECT branch_id, product_id, stock FROM branch_products',
    );
    const stockByBranchProduct = new Map(
      branchProducts.map((row) => [`${row.branch_id}:${row.product_id}`, row.stock]),
    );

    const branchIngredientRows = [];
    for (const branch of branches) {
      for (const ingredient of INGREDIENT_BY_KEY.values()) {
        let stock = 0;
        for (const product of products) {
          const recipe = recipeByProduct.get(product.id);
          if (!recipe) continue;
          const entry = recipe.find((item) => item.ingredientId === ingredient.id);
          if (!entry) continue;
          const productStock =
            stockByBranchProduct.get(`${branch.id}:${product.id}`) ?? product.stock ?? 0;
          if (productStock <= 0) continue;
          stock = Math.max(stock, productStock * entry.quantity);
        }
        branchIngredientRows.push({
          id: crypto.randomUUID(),
          branch_id: branch.id,
          ingredient_id: ingredient.id,
          stock,
          min_stock_alert: 5,
          is_available: true,
          created_at: now,
          updated_at: now,
        });
      }
    }

    if (branchIngredientRows.length > 0) {
      await queryInterface.bulkInsert('branch_ingredients', branchIngredientRows, {
        ignoreDuplicates: true,
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('branch_ingredients', null, {});
    await queryInterface.bulkDelete('product_ingredients', null, {});
    await queryInterface.bulkDelete('ingredients', null, {});
  },
};
