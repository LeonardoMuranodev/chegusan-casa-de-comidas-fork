import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  Category,
  Order,
  OrderDetail,
  OrderPromotion,
  Product,
  Promotion,
  PromotionProduct,
  Role,
  User,
} from '../models/index';

const BRANCH_ID = '11111111-1111-1111-1111-111111111111';

let adminCookie: string;
let clientCookie: string;
let categoryId: string;

/**
 * Crea un pedido con un único producto y la cantidad pedida, en el estado
 * indicado. Devuelve el id del pedido para poder cancelarlo después.
 */
const createOrderWith = async (
  productId: string,
  quantity: number,
  status: string,
  unitPrice = 1000,
) => {
  const order = await Order.create({
    userId: null,
    branchId: BRANCH_ID,
    deliveryAddress: 'Test Address 123',
    currentStatus: status,
    total: quantity * unitPrice,
    discount: 0,
    paymentMethod: 'Efectivo',
  });

  await OrderDetail.create({
    orderId: order.id,
    productId,
    quantity,
    unitPrice,
    observations: null,
  });

  return order;
};

const names = (body: { data: Array<{ name: string }> }) =>
  body.data.map((row) => row.name);

describe('Reportes admin de productos por unidades', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const branch = await Branch.create({
      id: BRANCH_ID,
      name: 'Test Branch Report',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const category = await Category.create({
      name: 'Pizzas Report',
      imageUrl: 'http://test.com/cat.png',
    });
    categoryId = category.id;

    const password = await bcrypt.hash('Password123!', 10);

    const clientRole = await Role.create({ name: 'usuario' });
    const client = await User.create({
      first_name: 'Test',
      last_name: 'Cliente',
      email: 'reportclient@example.com',
      password,
      phone: '1234567890',
      active: true,
      roleId: clientRole.id,
      branchId: branch.id,
    });

    const adminRole = await Role.create({ name: 'administrador' });
    const admin = await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'reportadmin@example.com',
      password,
      phone: '1234567891',
      active: true,
      roleId: adminRole.id,
      branchId: branch.id,
    });

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'reportclient@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'reportadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await OrderPromotion.destroy({ where: {}, force: true });
    await OrderDetail.destroy({ where: {}, force: true });
    await Order.destroy({ where: {}, force: true });
    await PromotionProduct.destroy({ where: {}, force: true });
    await Promotion.destroy({ where: {}, force: true });
    await Product.destroy({ where: {}, force: true });
  });

  const createProduct = (name: string, overrides: Partial<Product> = {}) =>
    Product.create({
      name,
      description: 'Test',
      price: 1000,
      imageUrl: 'http://test.com/image.png',
      stock: 100,
      isAvailable: true,
      isFeatured: false,
      categoryId,
      ...overrides,
    } as never);

  const createPromotion = async (
    name: string,
    type: Promotion['type'] = 'off_15',
    products: Product[] = [],
  ) => {
    const promotion = await Promotion.create({
      name,
      type,
      description: null,
      discountPercent: type === 'two_for_one' ? null : 15,
      validDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: '00:00',
      endTime: '23:59',
      imageUrl: null,
      isActive: true,
      branchId: null,
    });
    if (products.length > 0) await promotion.setProducts(products);
    return promotion;
  };

  type AppliedPromotionFixture = {
    promotion: Promotion;
    discountAmount: number;
    units: number;
    source?: 'line' | 'combo';
  };

  type PromotionOrderOptions = {
    branchId?: string;
    productId?: string;
    quantity?: number;
    unitPrice?: number;
    status?: string;
    total?: number;
    discount?: number;
    creationDate?: Date;
    promotions?: AppliedPromotionFixture[];
  };

  /**
   * Crea un pedido con sus filas de `order_promotions` sin pasar por el flujo de
   * compra. Permite aislar el reporte de la logica que decide que promo gana.
   */
  const createOrderForPromotionReport = async ({
    branchId,
    productId,
    quantity = 1,
    unitPrice = 1000,
    status = 'Entregado',
    total,
    discount = 0,
    creationDate,
    promotions = [],
  }: PromotionOrderOptions = {}) => {
    const order = await Order.create({
      userId: null,
      branchId: branchId ?? BRANCH_ID,
      deliveryAddress: 'Test Address 123',
      currentStatus: status,
      total: total ?? quantity * unitPrice - discount,
      discount,
      paymentMethod: 'Efectivo',
      ...(creationDate ? { creationDate } : {}),
    });

    if (productId) {
      await OrderDetail.create({
        orderId: order.id,
        productId,
        quantity,
        unitPrice,
        observations: null,
      });
    }

    if (promotions.length > 0) {
      await OrderPromotion.bulkCreate(
        promotions.map(({ promotion, discountAmount, units, source = 'line' }) => ({
          orderId: order.id,
          promotionId: promotion.id,
          promotionName: promotion.name,
          promotionType: promotion.type,
          discountPercent: promotion.discountPercent,
          discountAmount,
          source,
          units,
        })),
      );
    }

    return order;
  };

  describe('GET /api/admin/reports/products-by-units/best-selling', () => {
    it('ordena por unidades vendidas y no por facturacion', async () => {
      // Caro con una unidad vs barato con diez: por unidades el barato
      // va primero, por facturacion el caro.
      const caro = await createProduct('Caro', { price: 100000 });
      const barato = await createProduct('Barato', { price: 100 });

      await createOrderWith(caro.id, 1, 'Entregado', 100000);
      await createOrderWith(barato.id, 10, 'Entregado', 100);

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Barato', 'Caro']);
      expect(response.body.data[0].unitsSold).toBe(10);
      expect(response.body.data[1].unitsSold).toBe(1);
    });

    it('excluye las unidades de pedidos cancelados', async () => {
      const producto = await createProduct('ConCancelado');

      await createOrderWith(producto.id, 3, 'Entregado');
      const cancelado = await createOrderWith(producto.id, 99, 'Cancelado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data[0].unitsSold).toBe(3);

      // El pedido cancelado sigue existiendo: lo que se excluye son sus
      // unidades, no el pedido.
      expect(await Order.findByPk(cancelado.id)).not.toBeNull();
    });

    it('incluye productos nunca vendidos con 0 unidades', async () => {
      await createProduct('SinVentas');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].unitsSold).toBe(0);
      expect(response.body.pagination.total).toBe(1);
    });

    it('devuelve data vacia y total 0 cuando no hay productos', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(0);
    });

    it('marca como inactivo un producto no disponible', async () => {
      const desactivado = await createProduct('Desactivado', { isAvailable: false });
      await createOrderWith(desactivado.id, 2, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].isInactive).toBe(true);
      // Desactivar un producto no borra su historial de ventas.
      expect(response.body.data[0].unitsSold).toBe(2);
    });
  });

  describe('GET /api/admin/reports/products-by-units/least-selling', () => {
    it('ordena ascendente y pone los ceros primero', async () => {
      const mucho = await createProduct('Mucho');
      const poco = await createProduct('Poco');
      const nada = await createProduct('Nada');

      await createOrderWith(mucho.id, 50, 'Entregado');
      await createOrderWith(poco.id, 1, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Nada', 'Poco', 'Mucho']);
      expect(response.body.data[0].unitsSold).toBe(0);
    });

    it('coloca primero un producto cuya unica venta fue cancelada', async () => {
      const soloCancelado = await createProduct('SoloCancelado');
      const vendido = await createProduct('Vendido');

      await createOrderWith(soloCancelado.id, 5, 'Cancelado');
      await createOrderWith(vendido.id, 1, 'Entregado');

      const response = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['SoloCancelado', 'Vendido']);
      expect(response.body.data[0].unitsSold).toBe(0);
    });

    it('es el ranking inverso del de mas vendidos', async () => {
      const a = await createProduct('A');
      const b = await createProduct('B');
      const c = await createProduct('C');

      await createOrderWith(a.id, 7, 'Entregado');
      await createOrderWith(b.id, 2, 'Entregado');
      await createOrderWith(c.id, 40, 'Entregado');

      const best = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);
      const least = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(names(best.body)).toEqual(['C', 'A', 'B']);
      expect(names(least.body)).toEqual(['B', 'A', 'C']);
    });
  });

  describe('GET /api/admin/reports/promotions/more-used', () => {
    it('cuenta solo promociones aplicadas y no productos que pertenecen a la promo', async () => {
      const producto = await createProduct('Producto de promo');
      const promo = await createPromotion('Promo aplicada', 'off_15', [producto]);

      // Pedido con un producto de la promo, pero sin fila en order_promotions:
      // es el caso historico o el de una promo que no gano el descuento.
      await createOrderForPromotionReport({ productId: producto.id, quantity: 5 });
      await createOrderForPromotionReport({
        productId: producto.id,
        quantity: 2,
        total: 1800,
        discount: 200,
        promotions: [{ promotion: promo, discountAmount: 200, units: 2 }],
      });

      const response = await request(app)
        .get('/api/admin/reports/promotions/more-used')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([
        {
          promotionId: promo.id,
          name: 'Promo aplicada',
          type: 'off_15',
          ordersCount: 1,
          unitsUsed: 2,
        },
      ]);
      expect(response.body.pagination.total).toBe(1);
    });

    it('suma pedidos y unidades de order_promotions y excluye cancelados', async () => {
      const promo = await createPromotion('Promo acumulable');

      await createOrderForPromotionReport({
        promotions: [{ promotion: promo, discountAmount: 200, units: 2 }],
      });
      await createOrderForPromotionReport({
        promotions: [{ promotion: promo, discountAmount: 300, units: 3 }],
      });
      await createOrderForPromotionReport({
        status: 'Cancelado',
        promotions: [{ promotion: promo, discountAmount: 9900, units: 99 }],
      });

      const response = await request(app)
        .get('/api/admin/reports/promotions/more-used')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([
        expect.objectContaining({
          promotionId: promo.id,
          ordersCount: 2,
          unitsUsed: 5,
        }),
      ]);
      expect(response.body.pagination.total).toBe(1);
    });

    it('filtra por periodo usando la fecha del pedido', async () => {
      const promo = await createPromotion('Promo por periodo');
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15, 12);

      await createOrderForPromotionReport({
        creationDate: previousMonth,
        promotions: [{ promotion: promo, discountAmount: 900, units: 9 }],
      });
      await createOrderForPromotionReport({
        promotions: [{ promotion: promo, discountAmount: 100, units: 1 }],
      });

      const response = await request(app)
        .get(`/api/admin/reports/promotions/more-used?period=month&month=${currentMonth}`)
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data[0]).toMatchObject({ ordersCount: 1, unitsUsed: 1 });
    });

    it('filtra por sucursal del pedido', async () => {
      const OTHER_BRANCH_ID = '22222222-2222-2222-2222-222222222222';
      await Branch.findOrCreate({
        where: { id: OTHER_BRANCH_ID },
        defaults: {
          id: OTHER_BRANCH_ID,
          name: 'Otra Sucursal',
          street: 'San Martin',
          number: '456',
          city: 'Mendoza',
          phone: '1111111111',
          imageUrl: 'http://test.com/img.png',
          isActive: true,
        },
      });

      const promo = await createPromotion('Promo sucursal test');
      await createOrderForPromotionReport({
        branchId: BRANCH_ID,
        promotions: [{ promotion: promo, discountAmount: 100, units: 1 }],
      });
      await createOrderForPromotionReport({
        branchId: OTHER_BRANCH_ID,
        promotions: [{ promotion: promo, discountAmount: 100, units: 1 }],
      });

      const response = await request(app)
        .get(`/api/admin/reports/promotions/more-used?branchId=${BRANCH_ID}`)
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      const row = response.body.data.find((p: { promotionId: string }) => p.promotionId === promo.id);
      expect(row).toBeDefined();
      expect(row.ordersCount).toBe(1);
    });
  });

  describe('GET /api/admin/reports/promotions/least-used', () => {
    it('ordena por cantidad de pedidos ascendente e incluye promociones con 0 usos', async () => {
      const promoSinUso = await createPromotion('Promo 0 usos');
      const promoConUso = await createPromotion('Promo 2 usos');

      await createOrderForPromotionReport({
        promotions: [{ promotion: promoConUso, discountAmount: 200, units: 2 }],
      });
      await createOrderForPromotionReport({
        promotions: [{ promotion: promoConUso, discountAmount: 100, units: 1 }],
      });

      const response = await request(app)
        .get('/api/admin/reports/promotions/least-used')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
      const sinUso = response.body.data.find((p: { promotionId: string }) => p.promotionId === promoSinUso.id);
      expect(sinUso).toBeDefined();
      expect(sinUso.ordersCount).toBe(0);
      expect(sinUso.unitsUsed).toBe(0);
    });
  });

  describe('GET /api/admin/reports/promotions/top-revenue', () => {
    it('ordena por facturacion bruta generada y desglosa neto y descuento', async () => {
      const promoA = await createPromotion('Promo Facturacion A');
      const promoB = await createPromotion('Promo Facturacion B');

      // Pedido con promo A: total neto 8000, descuento 2000 -> bruto 10000
      await createOrderForPromotionReport({
        total: 8000,
        discount: 2000,
        promotions: [{ promotion: promoA, discountAmount: 2000, units: 2 }],
      });

      // Pedido con promo B: total neto 3000, descuento 500 -> bruto 3500
      await createOrderForPromotionReport({
        total: 3000,
        discount: 500,
        promotions: [{ promotion: promoB, discountAmount: 500, units: 1 }],
      });

      const response = await request(app)
        .get('/api/admin/reports/promotions/top-revenue')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      const rowA = response.body.data.find((p: { promotionId: string }) => p.promotionId === promoA.id);
      const rowB = response.body.data.find((p: { promotionId: string }) => p.promotionId === promoB.id);

      expect(rowA).toMatchObject({
        ordersCount: 1,
        grossRevenue: 10000,
        discountTotal: 2000,
        netRevenue: 8000,
      });

      expect(rowB).toMatchObject({
        ordersCount: 1,
        grossRevenue: 3500,
        discountTotal: 500,
        netRevenue: 3000,
      });
    });
  });

  describe('GET /api/admin/reports/promotions/sales-impact', () => {
    it('usa el descuento de la promo y no infiere por productos del pedido', async () => {
      const producto = await createProduct('Producto impacto');
      const promoA = await createPromotion('Promo impacto A', 'off_15', [producto]);
      const promoB = await createPromotion('Promo impacto B', 'two_for_one');

      // Pedido con un producto de la promo A, pero sin promo aplicada.
      await createOrderForPromotionReport({
        productId: producto.id,
        quantity: 5,
        total: 5000,
      });
      await createOrderForPromotionReport({
        status: 'Cancelado',
        promotions: [{ promotion: promoA, discountAmount: 999, units: 99 }],
      });
      await createOrderForPromotionReport({
        productId: producto.id,
        total: 850,
        discount: 150,
        promotions: [
          { promotion: promoA, discountAmount: 100, units: 2 },
          { promotion: promoB, discountAmount: 50, units: 1 },
        ],
      });

      const response = await request(app)
        .get(`/api/admin/reports/promotions/sales-impact?promotionId=${promoA.id}`)
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        promotionId: promoA.id,
        promotionName: 'Promo impacto A',
        ordersCount: 1,
        discountTotal: 100,
        netTotal: 850,
        grossTotal: 950,
        impactPercent: 10.5,
      });
    });

    it('agrega todas las promos sin duplicar pedidos con varias filas', async () => {
      const promoA = await createPromotion('Promo todas A');
      const promoB = await createPromotion('Promo todas B');

      await createOrderForPromotionReport({
        total: 850,
        discount: 150,
        promotions: [
          { promotion: promoA, discountAmount: 100, units: 2 },
          { promotion: promoB, discountAmount: 50, units: 1 },
        ],
      });
      await createOrderForPromotionReport({ total: 500 });

      const response = await request(app)
        .get('/api/admin/reports/promotions/sales-impact')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        promotionId: null,
        promotionName: null,
        ordersCount: 1,
        discountTotal: 150,
        netTotal: 850,
        grossTotal: 1000,
        impactPercent: 15,
      });
    });

    it('filtra impacto por sucursal del pedido', async () => {
      const OTHER_BRANCH = '33333333-3333-3333-3333-333333333333';
      await Branch.findOrCreate({
        where: { id: OTHER_BRANCH },
        defaults: {
          id: OTHER_BRANCH,
          name: 'Sucursal Impacto 3',
          street: 'San Martin',
          number: '789',
          city: 'Mendoza',
          phone: '3333333333',
          imageUrl: 'http://test.com/img3.png',
          isActive: true,
        },
      });

      const promo = await createPromotion('Promo branch impact');
      await createOrderForPromotionReport({
        branchId: BRANCH_ID,
        total: 900,
        discount: 100,
        promotions: [{ promotion: promo, discountAmount: 100, units: 1 }],
      });
      await createOrderForPromotionReport({
        branchId: OTHER_BRANCH,
        total: 450,
        discount: 50,
        promotions: [{ promotion: promo, discountAmount: 50, units: 1 }],
      });

      const response = await request(app)
        .get(`/api/admin/reports/promotions/sales-impact?branchId=${BRANCH_ID}&promotionId=${promo.id}`)
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        ordersCount: 1,
        discountTotal: 100,
        netTotal: 900,
        grossTotal: 1000,
      });
    });
  });

  describe('paginacion', () => {
    beforeEach(async () => {
      // Nombres numericos para que el desempate por nombre sea predecible.
      for (const [index, units] of [30, 10, 20].entries()) {
        const producto = await createProduct(`Prod ${index + 1}`);
        await createOrderWith(producto.id, units, 'Entregado');
      }
    });

    it('pagina con limit y offset sin repetir ni omitir filas', async () => {
      const page1 = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=2&page=1')
        .set('Cookie', adminCookie);
      const page2 = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=2&page=2')
        .set('Cookie', adminCookie);

      expect(page1.status).toBe(200);
      expect(page1.body.data.map((r: { unitsSold: number }) => r.unitsSold)).toEqual([30, 20]);
      expect(page2.body.data.map((r: { unitsSold: number }) => r.unitsSold)).toEqual([10]);
      expect(page1.body.pagination).toMatchObject({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
    });

    it('devuelve pagina vacia al pedir una pagina mas alla del total', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=2&page=9')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(3);
    });

    it('rechaza limit por encima del maximo', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling?limit=500')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(400);
    });

    it('aplica el mismo criterio en ambos reportes', async () => {
      const best = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', adminCookie);
      const least = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', adminCookie);

      expect(best.body.pagination.total).toBe(least.body.pagination.total);
    });
  });

  describe('control de acceso', () => {
    it('rechaza sin sesion con 401', async () => {
      const response = await request(app).get(
        '/api/admin/reports/products-by-units/best-selling',
      );

      expect(response.status).toBe(401);
    });

    it('rechaza a un usuario no administrador con 403', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/best-selling')
        .set('Cookie', clientCookie);

      expect(response.status).toBe(403);
    });

    it('rechaza a un usuario no administrador en el reporte de menos vendidos', async () => {
      const response = await request(app)
        .get('/api/admin/reports/products-by-units/least-selling')
        .set('Cookie', clientCookie);

      expect(response.status).toBe(403);
    });
  });
});
