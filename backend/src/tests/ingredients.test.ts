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
  Product,
  Role,
  User,
} from '../models/index';
import { getProductAvailabilityInBranch } from '../services/availability.service';
import { FALLBACK_ADMIN_EMAIL } from '../services/adminScope.service';

const BRANCH_A_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BRANCH_B_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

let adminCookie: string;
let categoryId: string;
let productId: string;
let panId: string;
let carneId: string;
let quesoId: string;
let cebollaId: string;

const auth = (req: Test, cookie: string) => req.set('Cookie', cookie);

const setIngredientStock = async (
  branchId: string,
  ingredientId: string,
  stock: number,
  extra: Record<string, unknown> = {},
) => {
  await BranchIngredient.update({ stock, ...extra }, { where: { branchId, ingredientId } });
};

describe('Ingredientes, recetas y stock derivado', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_A_ID,
      name: 'Sucursal Ingredientes A',
      street: 'Av. Siempre Viva',
      number: '100',
      city: 'CABA',
      phone: '1140000001',
      imageUrl: 'http://test.com/a.png',
      latitude: -34.6,
      longitude: -58.4,
      isActive: true,
    });
    await Branch.create({
      id: BRANCH_B_ID,
      name: 'Sucursal Ingredientes B',
      street: 'Av. Siempre Viva',
      number: '200',
      city: 'CABA',
      phone: '1140000002',
      imageUrl: 'http://test.com/b.png',
      latitude: -34.7,
      longitude: -58.5,
      isActive: true,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    await User.create({
      first_name: 'Admin',
      last_name: 'Ingredientes',
      email: 'admin.ingredientes@example.com',
      password,
      phone: '1111111111',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    await User.create({
      first_name: 'Admin',
      last_name: 'Respaldo',
      email: FALLBACK_ADMIN_EMAIL,
      password,
      phone: '1111111112',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_A_ID,
    });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.ingredientes@example.com', password: 'Password123!' });
    adminCookie = login.headers['set-cookie'][0];

    const category = await Category.create({
      name: 'Hamburguesas Test',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const createIngredient = async (name: string, unit: string) => {
      const res = await auth(request(app).post('/api/admin/ingredients'), adminCookie).send({
        name,
        unit,
        branchIds: [BRANCH_A_ID, BRANCH_B_ID],
      });
      expect(res.status).toBe(201);
      return res.body.data.id as string;
    };

    panId = await createIngredient('Pan de hamburguesa test', 'pan');
    carneId = await createIngredient('Medallón de carne test', 'medallón');
    quesoId = await createIngredient('Queso cheddar test', 'feta');
    cebollaId = await createIngredient('Cebolla test', 'unidad');

    const product = await auth(request(app).post('/api/products'), adminCookie).send({
      name: 'Burger de prueba',
      description: 'Producto con receta',
      price: 6000,
      imageUrl: 'http://test.com/burger.png',
      categoryId,
      prepTimeMinutes: 10,
      recipe: [
        { ingredientId: panId, quantity: 1 },
        { ingredientId: carneId, quantity: 2 },
        { ingredientId: quesoId, quantity: 1 },
        { ingredientId: cebollaId, quantity: 1 },
      ],
      branchIds: [BRANCH_A_ID, BRANCH_B_ID],
    });
    expect(product.status).toBe(201);
    productId = product.body.data.id;

    // Stock inicial: A permite 10 unidades (limita el pan), B sólo 2
    // (limita la carne: 4 medallones / 2 por unidad).
    await setIngredientStock(BRANCH_A_ID, panId, 10);
    await setIngredientStock(BRANCH_A_ID, carneId, 20);
    await setIngredientStock(BRANCH_A_ID, quesoId, 10);
    await setIngredientStock(BRANCH_A_ID, cebollaId, 10);

    await setIngredientStock(BRANCH_B_ID, panId, 5);
    await setIngredientStock(BRANCH_B_ID, carneId, 4);
    await setIngredientStock(BRANCH_B_ID, quesoId, 10);
    await setIngredientStock(BRANCH_B_ID, cebollaId, 10);
  });

  it('crea un ingrediente y lo asigna sólo a las sucursales indicadas', async () => {
    const res = await auth(request(app).post('/api/admin/ingredients'), adminCookie).send({
      name: 'Sal fina test',
      unit: 'unidad',
      minStockAlertDefault: 2,
      branchIds: [BRANCH_B_ID],
    });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Sal fina test');
    expect(res.body.data.branchStocks).toHaveLength(1);
    expect(res.body.data.branchStocks[0].branchId).toBe(BRANCH_B_ID);
    expect(res.body.data.branchStocks[0].stock).toBe(0);
  });

  it('lista el catálogo de ingredientes con el stock por sucursal', async () => {
    const res = await auth(
      request(app).get('/api/admin/ingredients').query({ search: 'carne test' }),
      adminCookie,
    );

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(carneId);
    expect(res.body.data[0].branchStocks).toHaveLength(2);
  });

  it('exige receta al crear un producto y asigna las sucursales elegidas', async () => {
    const withoutRecipe = await auth(request(app).post('/api/products'), adminCookie).send({
      name: 'Producto sin receta',
      price: 1000,
      imageUrl: 'http://test.com/sin.png',
      categoryId,
      branchIds: [BRANCH_A_ID],
    });
    expect(withoutRecipe.status).toBe(400);

    const created = await auth(request(app).post('/api/products'), adminCookie).send({
      name: 'Producto con receta nueva',
      price: 1000,
      imageUrl: 'http://test.com/nuevo.png',
      categoryId,
      recipe: [{ ingredientId: panId, quantity: 1 }],
      branchIds: [BRANCH_A_ID],
    });
    expect(created.status).toBe(201);
    expect(created.body.data.recipe).toHaveLength(1);
    expect(created.body.data.branchProducts).toHaveLength(1);
    expect(created.body.data.branchProducts[0].branchId).toBe(BRANCH_A_ID);
  });

  it('calcula el stock del producto desde la receta y los ingredientes', async () => {
    const res = await request(app).get(`/api/products/${productId}`);

    expect(res.status).toBe(200);
    // Máximo entre sucursales abiertas: A = 10, B = 2.
    expect(res.body.data.stock).toBe(10);
    expect(res.body.data.hasRecipe).toBe(true);
  });

  it('expone el desglose del stock en la página de stock del admin', async () => {
    const res = await auth(
      request(app).get(`/api/admin/branches/${BRANCH_A_ID}/stock`),
      adminCookie,
    );

    expect(res.status).toBe(200);
    const item = res.body.data.find(
      (row: { productId: string }) => row.productId === productId,
    );
    expect(item).toBeDefined();
    expect(item.stock).toBe(10);
    expect(item.stockLevel).toBe('ok');
    expect(item.stockSource).toBe('recipe');
    expect(item.ingredients).toHaveLength(4);
    expect(item.limitingIngredient.ingredientId).toBe(panId);
    expect(item.limitingIngredient.availableUnits).toBe(10);
  });

  it('no permite editar a mano el stock de un producto con receta', async () => {
    const res = await auth(
      request(app).put(`/api/admin/branches/${BRANCH_A_ID}/stock/${productId}`),
      adminCookie,
    ).send({ stock: 5 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PRODUCT_USES_INGREDIENTS');
  });

  it('permite ajustar el umbral de alerta del producto', async () => {
    const res = await auth(
      request(app).put(`/api/admin/branches/${BRANCH_A_ID}/stock/${productId}`),
      adminCookie,
    ).send({ minStockAlert: 12 });

    expect(res.status).toBe(200);
    expect(res.body.data.minStockAlert).toBe(12);
    expect(res.body.data.stockLevel).toBe('low_stock');

    await BranchProduct.update(
      { minStockAlert: 5 },
      { where: { branchId: BRANCH_A_ID, productId } },
    );
  });

  it('pausar un ingrediente deja el producto sin disponibilidad en esa sucursal', async () => {
    const pause = await auth(
      request(app).put(`/api/admin/branches/${BRANCH_A_ID}/ingredients/${quesoId}`),
      adminCookie,
    ).send({ isAvailable: false });
    expect(pause.status).toBe(200);
    expect(pause.body.data.isAvailable).toBe(false);

    const stock = await auth(
      request(app).get(`/api/admin/branches/${BRANCH_A_ID}/stock`),
      adminCookie,
    );
    const item = stock.body.data.find(
      (row: { productId: string }) => row.productId === productId,
    );
    expect(item.stock).toBe(0);
    expect(item.stockLevel).toBe('out_of_stock');
    expect(item.limitingIngredient.ingredientId).toBe(quesoId);

    const resume = await auth(
      request(app).put(`/api/admin/branches/${BRANCH_A_ID}/ingredients/${quesoId}`),
      adminCookie,
    ).send({ isAvailable: true });
    expect(resume.status).toBe(200);
  });

  it('clasifica el stock de ingredientes en ok, low_stock y out_of_stock', async () => {
    await setIngredientStock(BRANCH_A_ID, carneId, 1);
    await setIngredientStock(BRANCH_A_ID, quesoId, 0);

    const res = await auth(
      request(app).get(`/api/admin/branches/${BRANCH_A_ID}/ingredients`),
      adminCookie,
    );

    expect(res.status).toBe(200);
    const byId = new Map(
      res.body.data.map((row: { ingredientId: string; stockLevel: string }) => [
        row.ingredientId,
        row.stockLevel,
      ]),
    );
    expect(byId.get(carneId)).toBe('low_stock');
    expect(byId.get(quesoId)).toBe('out_of_stock');
    expect(byId.get(panId)).toBe('ok');
    expect(res.body.summary).toMatchObject({
      total: 4,
      optimal: 2,
      lowStock: 1,
      outOfStock: 1,
    });

    await setIngredientStock(BRANCH_A_ID, carneId, 20);
    await setIngredientStock(BRANCH_A_ID, quesoId, 10);
  });

  it('desasignar un ingrediente de una sucursal corta la disponibilidad', async () => {
    const res = await auth(
      request(app).put(`/api/admin/ingredients/${carneId}`),
      adminCookie,
    ).send({ branchIds: [BRANCH_A_ID] });

    expect(res.status).toBe(200);
    const rowB = res.body.data.branchStocks.find(
      (row: { branchId: string }) => row.branchId === BRANCH_B_ID,
    );
    expect(rowB.isAvailable).toBe(false);

    const availabilityB = await getProductAvailabilityInBranch(productId, BRANCH_B_ID);
    expect(availabilityB).toBe(0);

    // Reasignarlo vuelve a habilitar la fila existente (no la duplica).
    const restore = await auth(
      request(app).put(`/api/admin/ingredients/${carneId}`),
      adminCookie,
    ).send({ branchIds: [BRANCH_A_ID, BRANCH_B_ID] });
    expect(restore.status).toBe(200);
    const rows = await BranchIngredient.findAll({
      where: { ingredientId: carneId, branchId: BRANCH_B_ID },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].isAvailable).toBe(true);
  });

  it('no permite cambiar la unidad de un ingrediente que está en recetas', async () => {
    const res = await auth(
      request(app).put(`/api/admin/ingredients/${carneId}`),
      adminCookie,
    ).send({ unit: 'kg' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INGREDIENT_UNIT_IN_USE');
  });

  it('no permite eliminar un ingrediente en uso y desactiva los que no se usan', async () => {
    const inUse = await auth(
      request(app).delete(`/api/admin/ingredients/${carneId}`),
      adminCookie,
    );
    expect(inUse.status).toBe(400);
    expect(inUse.body.error.code).toBe('INGREDIENT_IN_USE');

    const unused = await auth(
      request(app).post('/api/admin/ingredients'),
      adminCookie,
    ).send({ name: 'Ingrediente temporal test', unit: 'unidad', branchIds: [BRANCH_A_ID] });
    expect(unused.status).toBe(201);

    const removed = await auth(
      request(app).delete(`/api/admin/ingredients/${unused.body.data.id}`),
      adminCookie,
    );
    expect(removed.status).toBe(204);

    const row = await Ingredient.findByPk(unused.body.data.id);
    expect(row?.isActive).toBe(false);
  });

  it('reemplaza la receta y valida ingredientes repetidos o vacíos', async () => {
    const replaced = await auth(
      request(app).put(`/api/products/${productId}/recipe`),
      adminCookie,
    ).send({
      recipe: [
        { ingredientId: panId, quantity: 1 },
        { ingredientId: carneId, quantity: 1 },
      ],
    });

    expect(replaced.status).toBe(200);
    expect(replaced.body.data.recipe).toHaveLength(2);
    expect(replaced.body.data.recipe.map((item: { quantity: number }) => item.quantity)).toEqual([
      1, 1,
    ]);

    const fetched = await auth(
      request(app).get(`/api/products/${productId}/recipe`),
      adminCookie,
    );
    expect(fetched.status).toBe(200);
    expect(fetched.body.data).toHaveLength(2);

    const empty = await auth(
      request(app).put(`/api/products/${productId}/recipe`),
      adminCookie,
    ).send({ recipe: [] });
    expect(empty.status).toBe(400);

    const duplicated = await auth(
      request(app).put(`/api/products/${productId}/recipe`),
      adminCookie,
    ).send({
      recipe: [
        { ingredientId: panId, quantity: 1 },
        { ingredientId: panId, quantity: 2 },
      ],
    });
    expect(duplicated.status).toBe(400);
  });

  it('una sucursal nueva hereda el catálogo activo con stock 0', async () => {
    const activeProducts = await Product.count({ where: { isAvailable: true } });
    const activeIngredients = await Ingredient.count({ where: { isActive: true } });

    const inactive = await Ingredient.create({
      name: 'Ingrediente inactivo alta test',
      unit: 'unidad',
      isActive: false,
      minStockAlertDefault: 3,
    });

    const res = await auth(request(app).post('/api/admin/branches'), adminCookie).send({
      name: 'Sucursal Nueva Test',
      street: 'Calle Nueva',
      number: '999',
      city: 'CABA',
      phone: '1140009999',
      imageUrl: 'http://test.com/nueva.png',
      latitude: -34.61,
      longitude: -58.41,
      isActive: true,
      schedules: [{ dayOfWeek: 1, openingTime: '10:00', closingTime: '23:00' }],
    });

    expect(res.status).toBe(201);
    const newBranchId = res.body.data.id;

    expect(await BranchProduct.count({ where: { branchId: newBranchId } })).toBe(
      activeProducts,
    );
    expect(await BranchIngredient.count({ where: { branchId: newBranchId } })).toBe(
      activeIngredients,
    );

    const productRow = await BranchProduct.findOne({
      where: { branchId: newBranchId, productId },
    });
    expect(productRow).not.toBeNull();
    expect(productRow?.stock).toBe(0);
    expect(productRow?.minStockAlert).toBe(5);
    expect(productRow?.isAvailable).toBe(true);

    const pan = await Ingredient.findByPk(panId);
    const panRow = await BranchIngredient.findOne({
      where: { branchId: newBranchId, ingredientId: panId },
    });
    expect(panRow).not.toBeNull();
    expect(panRow?.stock).toBe(0);
    expect(panRow?.minStockAlert).toBe(pan?.minStockAlertDefault);
    expect(panRow?.isAvailable).toBe(true);

    // Nace en 0: el stock real se carga después desde la pestaña Ingredientes.
    expect(await getProductAvailabilityInBranch(productId, newBranchId)).toBe(0);

    // Los ingredientes inactivos no se provisionan.
    expect(
      await BranchIngredient.count({
        where: { branchId: newBranchId, ingredientId: inactive.id },
      }),
    ).toBe(0);

    await inactive.destroy();
  });

  it('desactivar un ingrediente deja el producto en 0 sin apagar productos ni sucursales', async () => {
    const used = await auth(
      request(app).get(`/api/admin/ingredients/${carneId}/products`),
      adminCookie,
    );
    expect(used.status).toBe(200);
    expect(used.body.data.map((row: { id: string }) => row.id)).toContain(productId);

    const availableA = await getProductAvailabilityInBranch(productId, BRANCH_A_ID);
    const availableB = await getProductAvailabilityInBranch(productId, BRANCH_B_ID);
    expect(availableA).toBeGreaterThan(0);
    expect(availableB).toBeGreaterThan(0);

    const deactivate = await auth(
      request(app).put(`/api/admin/ingredients/${carneId}`),
      adminCookie,
    ).send({ isActive: false });
    expect(deactivate.status).toBe(200);

    // No hay cascade persistente: los interruptores manuales quedan intactos.
    const branchRows = await BranchIngredient.findAll({ where: { ingredientId: carneId } });
    expect(branchRows.length).toBeGreaterThan(0);
    expect(branchRows.every((row) => row.isAvailable === true)).toBe(true);

    const product = await Product.findByPk(productId);
    expect(product?.isAvailable).toBe(true);

    // La disponibilidad es derivada: el producto queda en 0 en todas las sucursales.
    expect(await getProductAvailabilityInBranch(productId, BRANCH_A_ID)).toBe(0);
    expect(await getProductAvailabilityInBranch(productId, BRANCH_B_ID)).toBe(0);

    // Reactivar restaura el stock real sin pasos manuales.
    const reactivate = await auth(
      request(app).put(`/api/admin/ingredients/${carneId}`),
      adminCookie,
    ).send({ isActive: true });
    expect(reactivate.status).toBe(200);

    expect(await getProductAvailabilityInBranch(productId, BRANCH_A_ID)).toBe(availableA);
    expect(await getProductAvailabilityInBranch(productId, BRANCH_B_ID)).toBe(availableB);
  });
});
