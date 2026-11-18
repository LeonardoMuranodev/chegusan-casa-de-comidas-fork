'use strict';

const CATEGORY_IMAGES = require('./categoryImages');

/**
 * Menú demo canónico de la casa de comidas.
 *
 * Es la única fuente de verdad del menú demo: la usa el script manual
 * `create-menu` (categorías, ingredientes, productos y recetas).
 *
 * `stock` es el stock inicial de cada ingrediente por sucursal. Todas las
 * sucursales arrancan con el mismo valor; si más adelante se necesita
 * diferenciar, se puede cambiar a un objeto { [branchName]: number }.
 */

const CATEGORIES = [
  { id: 'a0000000-0000-4000-8000-000000000001', name: 'Hamburguesas' },
  { id: 'a0000000-0000-4000-8000-000000000002', name: 'Pizzas' },
  { id: 'a0000000-0000-4000-8000-000000000003', name: 'Empanadas' },
  { id: 'a0000000-0000-4000-8000-000000000004', name: 'Bebidas' },
  { id: 'a0000000-0000-4000-8000-000000000005', name: 'Postres' },
  { id: 'a0000000-0000-4000-8000-000000000006', name: 'Combos' },
  { id: 'a0000000-0000-4000-8000-000000000007', name: 'Papas & Sides' },
].map((category) => ({
  ...category,
  imageUrl: CATEGORY_IMAGES[category.name],
}));

const INGREDIENTS = [
  { name: 'Pan de hamburguesa', unit: 'pan', stock: 60 },
  { name: 'Medallón de carne', unit: 'medallón', stock: 80 },
  { name: 'Medallón de pollo', unit: 'medallón', stock: 20 },
  { name: 'Medallón vegetal', unit: 'medallón', stock: 20 },
  { name: 'Masa de pizza', unit: 'unidad', stock: 20 },
  { name: 'Masa de empanada', unit: 'unidad', stock: 80 },
  { name: 'Cheddar', unit: 'feta', stock: 60 },
  { name: 'Mozzarella', unit: 'feta', stock: 50 },
  { name: 'Lechuga', unit: 'unidad', stock: 40 },
  { name: 'Tomate', unit: 'unidad', stock: 50 },
  { name: 'Cebolla', unit: 'unidad', stock: 30 },
  { name: 'Jalapeño', unit: 'unidad', stock: 30 },
  { name: 'Morrón', unit: 'unidad', stock: 20 },
  { name: 'Aceitunas', unit: 'unidad', stock: 40 },
  { name: 'Bacon', unit: 'feta', stock: 30 },
  { name: 'Pepperoni', unit: 'feta', stock: 30 },
  { name: 'Jamón', unit: 'feta', stock: 20 },
  { name: 'Huevo', unit: 'unidad', stock: 20 },
  { name: 'Salsa Chegusan', unit: 'porción', stock: 50 },
  { name: 'Salsa picante', unit: 'porción', stock: 30 },
  { name: 'Mayonesa', unit: 'porción', stock: 20 },
  { name: 'Salsa BBQ', unit: 'porción', stock: 30 },
  { name: 'Salsa de tomate', unit: 'porción', stock: 40 },
  { name: 'Dulce de leche', unit: 'porción', stock: 20 },
  { name: 'Porción de papas', unit: 'porción', stock: 60 },
  { name: 'Aros de cebolla', unit: 'porción', stock: 25 },
  { name: 'Porción de nuggets', unit: 'porción', stock: 25 },
  { name: 'Botella Coca-Cola 500 ml', unit: 'botella', stock: 36 },
  { name: 'Botella Sprite 500 ml', unit: 'botella', stock: 30 },
  { name: 'Botella de agua mineral 500 ml', unit: 'botella', stock: 30 },
  { name: 'Limón', unit: 'unidad', stock: 30 },
  { name: 'Azúcar', unit: 'unidad', stock: 30 },
  { name: 'Agua', unit: 'vaso', stock: 30 },
  { name: 'Brownie', unit: 'unidad', stock: 20 },
  { name: 'Bocha de helado', unit: 'unidad', stock: 40 },
  { name: 'Flan', unit: 'unidad', stock: 15 },
  { name: 'Caramelo', unit: 'porción', stock: 15 },
  { name: 'Relleno de carne', unit: 'porción', stock: 60 },
  { name: 'Relleno de pollo', unit: 'porción', stock: 40 },
  { name: 'Relleno de jamón y queso', unit: 'porción', stock: 40 },
  { name: 'Relleno de humita', unit: 'porción', stock: 30 },
];

const BASE_PRODUCTS = [
  // ── Hamburguesas ──────────────────────────────────────────────────────
  {
    name: 'Clásica Chegusan',
    category: 'Hamburguesas',
    price: 7800,
    description: 'Carne, cheddar, lechuga, tomate y salsa Chegusan.',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón de carne', quantity: 1 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Lechuga', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
      { ingredient: 'Salsa Chegusan', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Medallón de carne extra', ingredient: 'Medallón de carne', priceDelta: 1600, quantityDelta: 1 },
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'extra', name: 'Bacon crocante', ingredient: 'Bacon', priceDelta: 900, quantityDelta: 1 },
      { type: 'remove', name: 'Tomate', ingredient: 'Tomate', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Lechuga', ingredient: 'Lechuga', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Salsa Chegusan', ingredient: 'Salsa Chegusan', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Doble Chegusan',
    category: 'Hamburguesas',
    price: 9900,
    description: 'Doble carne, cheddar, cebolla, tomate y salsa Chegusan.',
    imageUrl:
      'https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?auto=format&fit=crop&w=700&q=80',
    isFeatured: true,
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón de carne', quantity: 2 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Cebolla', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
      { ingredient: 'Salsa Chegusan', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Medallón de carne extra', ingredient: 'Medallón de carne', priceDelta: 1600, quantityDelta: 1 },
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'extra', name: 'Bacon crocante', ingredient: 'Bacon', priceDelta: 900, quantityDelta: 1 },
      { type: 'remove', name: 'Cebolla', ingredient: 'Cebolla', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Tomate', ingredient: 'Tomate', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Salsa Chegusan', ingredient: 'Salsa Chegusan', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'La Criminal',
    category: 'Hamburguesas',
    price: 9200,
    description: 'Doble carne, jalapeño y salsa picante.',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón de carne', quantity: 2 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Jalapeño', quantity: 2 },
      { ingredient: 'Salsa picante', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Medallón de carne extra', ingredient: 'Medallón de carne', priceDelta: 1600, quantityDelta: 1 },
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'extra', name: 'Jalapeño extra', ingredient: 'Jalapeño', priceDelta: 600, quantityDelta: 1 },
      { type: 'remove', name: 'Jalapeño', ingredient: 'Jalapeño', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Salsa picante', ingredient: 'Salsa picante', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Veggie Chegusan',
    category: 'Hamburguesas',
    price: 8300,
    description: 'Medallón vegetal, cheddar, lechuga y tomate.',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón vegetal', quantity: 1 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Lechuga', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Medallón vegetal extra', ingredient: 'Medallón vegetal', priceDelta: 1500, quantityDelta: 1 },
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'remove', name: 'Tomate', ingredient: 'Tomate', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Lechuga', ingredient: 'Lechuga', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Chegusan Bacon',
    category: 'Hamburguesas',
    price: 9600,
    description: 'Carne, cheddar, bacon, cebolla y salsa BBQ.',
    imageUrl:
      'https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?auto=format&fit=crop&w=700&q=80',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón de carne', quantity: 1 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Bacon', quantity: 2 },
      { ingredient: 'Cebolla', quantity: 1 },
      { ingredient: 'Salsa BBQ', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Medallón de carne extra', ingredient: 'Medallón de carne', priceDelta: 1600, quantityDelta: 1 },
      { type: 'extra', name: 'Bacon extra', ingredient: 'Bacon', priceDelta: 900, quantityDelta: 1 },
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'remove', name: 'Cebolla', ingredient: 'Cebolla', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Salsa BBQ', ingredient: 'Salsa BBQ', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Crispy Pollo',
    category: 'Hamburguesas',
    price: 8900,
    description: 'Medallón de pollo, cheddar, lechuga, tomate y mayonesa.',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón de pollo', quantity: 1 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Lechuga', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
      { ingredient: 'Mayonesa', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Medallón de pollo extra', ingredient: 'Medallón de pollo', priceDelta: 1500, quantityDelta: 1 },
      { type: 'extra', name: 'Bacon crocante', ingredient: 'Bacon', priceDelta: 900, quantityDelta: 1 },
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'remove', name: 'Mayonesa', ingredient: 'Mayonesa', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Tomate', ingredient: 'Tomate', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Lechuga', ingredient: 'Lechuga', priceDelta: 0, quantityDelta: -1 },
    ],
  },

  // ── Combos ────────────────────────────────────────────────────────────
  {
    name: 'Combo Barrio',
    category: 'Combos',
    price: 11500,
    description: 'Dos clásicas con papas.',
    isFeatured: true,
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 2 },
      { ingredient: 'Medallón de carne', quantity: 2 },
      { ingredient: 'Cheddar', quantity: 2 },
      { ingredient: 'Lechuga', quantity: 2 },
      { ingredient: 'Tomate', quantity: 2 },
      { ingredient: 'Salsa Chegusan', quantity: 2 },
      { ingredient: 'Porción de papas', quantity: 1 },
    ],
  },
  {
    name: 'Combo Doble Chegusan',
    category: 'Combos',
    price: 12900,
    description: 'Doble Chegusan + papas + Coca-Cola 500 ml.',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón de carne', quantity: 2 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Cebolla', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
      { ingredient: 'Salsa Chegusan', quantity: 1 },
      { ingredient: 'Porción de papas', quantity: 1 },
      { ingredient: 'Botella Coca-Cola 500 ml', quantity: 1 },
    ],
  },
  {
    name: 'Combo Veggie',
    category: 'Combos',
    price: 11900,
    description: 'Veggie Chegusan + papas + limonada.',
    recipe: [
      { ingredient: 'Pan de hamburguesa', quantity: 1 },
      { ingredient: 'Medallón vegetal', quantity: 1 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Lechuga', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
      { ingredient: 'Porción de papas', quantity: 1 },
      { ingredient: 'Limón', quantity: 2 },
      { ingredient: 'Azúcar', quantity: 2 },
      { ingredient: 'Agua', quantity: 1 },
    ],
  },

  // ── Papas & Sides ─────────────────────────────────────────────────────
  {
    name: 'Papas Chegusan',
    category: 'Papas & Sides',
    price: 3200,
    description: 'Papas fritas clásicas.',
    recipe: [{ ingredient: 'Porción de papas', quantity: 1 }],
    options: [
      { type: 'extra', name: 'Bañadas en Cheddar', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'extra', name: 'Con Bacon crocante', ingredient: 'Bacon', priceDelta: 900, quantityDelta: 1 },
    ],
  },
  {
    name: 'Papas cheddar y bacon',
    category: 'Papas & Sides',
    price: 3800,
    description: 'Papas con cheddar y bacon.',
    imageUrl:
      'https://images.unsplash.com/photo-1771818708792-d671ae9b4b46?fm=jpg&q=60&w=700&auto=format&fit=crop',
    recipe: [
      { ingredient: 'Porción de papas', quantity: 1 },
      { ingredient: 'Cheddar', quantity: 1 },
      { ingredient: 'Bacon', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Cheddar extra', ingredient: 'Cheddar', priceDelta: 800, quantityDelta: 1 },
      { type: 'extra', name: 'Bacon extra', ingredient: 'Bacon', priceDelta: 900, quantityDelta: 1 },
      { type: 'remove', name: 'Bacon', ingredient: 'Bacon', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Aros de cebolla',
    category: 'Papas & Sides',
    price: 3400,
    description: 'Aros de cebolla con salsa BBQ.',
    recipe: [
      { ingredient: 'Aros de cebolla', quantity: 1 },
      { ingredient: 'Salsa BBQ', quantity: 1 },
    ],
    options: [
      { type: 'remove', name: 'Salsa BBQ', ingredient: 'Salsa BBQ', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Nuggets de pollo',
    category: 'Papas & Sides',
    price: 3900,
    description: 'Nuggets con salsa BBQ.',
    recipe: [
      { ingredient: 'Porción de nuggets', quantity: 1 },
      { ingredient: 'Salsa BBQ', quantity: 1 },
    ],
    options: [
      { type: 'remove', name: 'Salsa BBQ', ingredient: 'Salsa BBQ', priceDelta: 0, quantityDelta: -1 },
    ],
  },

  // ── Pizzas ────────────────────────────────────────────────────────────
  {
    name: 'Muzzarella',
    category: 'Pizzas',
    price: 8500,
    description: 'Salsa de tomate, mozzarella y aceitunas.',
    recipe: [
      { ingredient: 'Masa de pizza', quantity: 1 },
      { ingredient: 'Salsa de tomate', quantity: 1 },
      { ingredient: 'Mozzarella', quantity: 1 },
      { ingredient: 'Aceitunas', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Mozzarella extra', ingredient: 'Mozzarella', priceDelta: 1200, quantityDelta: 1 },
      { type: 'remove', name: 'Aceitunas', ingredient: 'Aceitunas', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Napolitana',
    category: 'Pizzas',
    price: 9500,
    description: 'Mozzarella, tomate y aceitunas.',
    recipe: [
      { ingredient: 'Masa de pizza', quantity: 1 },
      { ingredient: 'Salsa de tomate', quantity: 1 },
      { ingredient: 'Mozzarella', quantity: 1 },
      { ingredient: 'Tomate', quantity: 1 },
      { ingredient: 'Aceitunas', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Mozzarella extra', ingredient: 'Mozzarella', priceDelta: 1200, quantityDelta: 1 },
      { type: 'remove', name: 'Tomate', ingredient: 'Tomate', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Aceitunas', ingredient: 'Aceitunas', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Pepperoni',
    category: 'Pizzas',
    price: 10500,
    description: 'Mozzarella y pepperoni.',
    recipe: [
      { ingredient: 'Masa de pizza', quantity: 1 },
      { ingredient: 'Salsa de tomate', quantity: 1 },
      { ingredient: 'Mozzarella', quantity: 1 },
      { ingredient: 'Pepperoni', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Pepperoni extra', ingredient: 'Pepperoni', priceDelta: 1400, quantityDelta: 1 },
      { type: 'extra', name: 'Mozzarella extra', ingredient: 'Mozzarella', priceDelta: 1200, quantityDelta: 1 },
    ],
  },
  {
    name: 'Especial Chegusan',
    category: 'Pizzas',
    price: 11500,
    description: 'Jamón, morrón, aceitunas y huevo.',
    recipe: [
      { ingredient: 'Masa de pizza', quantity: 1 },
      { ingredient: 'Salsa de tomate', quantity: 1 },
      { ingredient: 'Mozzarella', quantity: 1 },
      { ingredient: 'Jamón', quantity: 1 },
      { ingredient: 'Morrón', quantity: 1 },
      { ingredient: 'Aceitunas', quantity: 1 },
      { ingredient: 'Huevo', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Mozzarella extra', ingredient: 'Mozzarella', priceDelta: 1200, quantityDelta: 1 },
      { type: 'remove', name: 'Morrón', ingredient: 'Morrón', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Aceitunas', ingredient: 'Aceitunas', priceDelta: 0, quantityDelta: -1 },
      { type: 'remove', name: 'Huevo', ingredient: 'Huevo', priceDelta: 0, quantityDelta: -1 },
    ],
  },

  // ── Empanadas ─────────────────────────────────────────────────────────
  {
    name: 'Empanada de carne',
    category: 'Empanadas',
    price: 1800,
    description: 'Relleno de carne.',
    recipe: [
      { ingredient: 'Masa de empanada', quantity: 1 },
      { ingredient: 'Relleno de carne', quantity: 1 },
    ],
  },
  {
    name: 'Empanada de pollo',
    category: 'Empanadas',
    price: 1800,
    description: 'Relleno de pollo.',
    recipe: [
      { ingredient: 'Masa de empanada', quantity: 1 },
      { ingredient: 'Relleno de pollo', quantity: 1 },
    ],
  },
  {
    name: 'Empanada de jamón y queso',
    category: 'Empanadas',
    price: 1800,
    description: 'Jamón y queso.',
    recipe: [
      { ingredient: 'Masa de empanada', quantity: 1 },
      { ingredient: 'Relleno de jamón y queso', quantity: 1 },
    ],
  },
  {
    name: 'Empanada de humita',
    category: 'Empanadas',
    price: 1700,
    description: 'Humita.',
    recipe: [
      { ingredient: 'Masa de empanada', quantity: 1 },
      { ingredient: 'Relleno de humita', quantity: 1 },
    ],
  },

  // ── Bebidas ───────────────────────────────────────────────────────────
  {
    name: 'Coca-Cola 500 ml',
    category: 'Bebidas',
    price: 1800,
    description: 'Bien fría.',
    recipe: [{ ingredient: 'Botella Coca-Cola 500 ml', quantity: 1 }],
  },
  {
    name: 'Sprite 500 ml',
    category: 'Bebidas',
    price: 1800,
    description: 'Bien fría.',
    recipe: [{ ingredient: 'Botella Sprite 500 ml', quantity: 1 }],
  },
  {
    name: 'Agua mineral 500 ml',
    category: 'Bebidas',
    price: 1500,
    description: 'Sin gas.',
    recipe: [{ ingredient: 'Botella de agua mineral 500 ml', quantity: 1 }],
  },
  {
    name: 'Limonada casera',
    category: 'Bebidas',
    price: 2200,
    description: 'Limón, azúcar y agua.',
    recipe: [
      { ingredient: 'Limón', quantity: 2 },
      { ingredient: 'Azúcar', quantity: 2 },
      { ingredient: 'Agua', quantity: 1 },
    ],
    options: [
      { type: 'remove', name: 'Azúcar', ingredient: 'Azúcar', priceDelta: 0, quantityDelta: -1 },
    ],
  },

  // ── Postres ───────────────────────────────────────────────────────────
  {
    name: 'Brownie con helado',
    category: 'Postres',
    price: 3500,
    description: 'Brownie tibio con bocha de helado.',
    imageUrl:
      'https://images.unsplash.com/photo-1636405189565-4cbc66136815?fm=jpg&q=60&w=700&auto=format&fit=crop',
    isFeatured: true,
    recipe: [
      { ingredient: 'Brownie', quantity: 1 },
      { ingredient: 'Bocha de helado', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Bocha de helado extra', ingredient: 'Bocha de helado', priceDelta: 900, quantityDelta: 1 },
      { type: 'extra', name: 'Bañado en Dulce de Leche', ingredient: 'Dulce de leche', priceDelta: 600, quantityDelta: 1 },
    ],
  },
  {
    name: 'Flan casero',
    category: 'Postres',
    price: 2900,
    description: 'Con caramelo.',
    imageUrl:
      'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?fm=jpg&q=60&w=700&auto=format&fit=crop',
    recipe: [
      { ingredient: 'Flan', quantity: 1 },
      { ingredient: 'Caramelo', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Dulce de leche extra', ingredient: 'Dulce de leche', priceDelta: 600, quantityDelta: 1 },
      { type: 'remove', name: 'Caramelo', ingredient: 'Caramelo', priceDelta: 0, quantityDelta: -1 },
    ],
  },
  {
    name: 'Helado con dulce de leche',
    category: 'Postres',
    price: 2800,
    description: 'Dos bochas con dulce de leche.',
    recipe: [
      { ingredient: 'Bocha de helado', quantity: 2 },
      { ingredient: 'Dulce de leche', quantity: 1 },
    ],
    options: [
      { type: 'extra', name: 'Dulce de leche extra', ingredient: 'Dulce de leche', priceDelta: 600, quantityDelta: 1 },
    ],
  },
];

const PRODUCTS = BASE_PRODUCTS.map((product) => ({
  prepTimeMinutes: 10,
  isFeatured: false,
  ...product,
  imageUrl: product.imageUrl ?? CATEGORY_IMAGES[product.category],
}));

module.exports = {
  CATEGORIES,
  INGREDIENTS,
  PRODUCTS,
};
