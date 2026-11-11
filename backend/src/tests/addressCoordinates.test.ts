import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Address, Product, Category } from '../models/index';
import bcrypt from 'bcryptjs';
import { createTestSettings } from './testSettings';

const NOMINATIM_OK = () =>
  new Response(
    JSON.stringify([
      {
        lat: '-34.6045415',
        lon: '-58.3958768',
        display_name: 'Avenida Corrientes, CABA, Argentina',
      },
    ]),
    { status: 200 },
  );

describe('Coordenadas de dirección', () => {
  let branch: Branch;
  let role: Role;
  let userCookie: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await createTestSettings();

    branch = await Branch.create({
      name: 'Sucursal Coordenadas',
      street: 'Av. Corrientes',
      number: '1000',
      city: 'CABA',
      phone: '1140000000',
      imageUrl: 'http://test.com/sucursal.png',
      latitude: -34.6037,
      longitude: -58.3816,
      isActive: true,
    });

    role = await Role.create({ name: 'usuario' });

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Coords',
      last_name: 'User',
      email: 'coords@example.com',
      password: hashedPassword,
      phone: '1144444444',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'coords@example.com', password: 'Password123!' });
    userCookie = login.headers['set-cookie'][0];
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('guarda las coordenadas que envía el cliente al crear una dirección', async () => {
    const response = await request(app)
      .post('/api/addresses')
      .set('Cookie', userCookie)
      .send({
        street: 'Av. Corrientes',
        number: '1234',
        city: 'CABA',
        postalCode: 'C1043AAZ',
        latitude: -34.6045415,
        longitude: -58.3958768,
      });

    expect(response.status).toBe(201);
    expect(Number(response.body.latitude)).toBeCloseTo(-34.6045415, 5);
    expect(Number(response.body.longitude)).toBeCloseTo(-58.3958768, 5);
  });

  it('geocodifica en el servidor cuando la dirección llega sin coordenadas', async () => {
    const fetchStub = vi.fn().mockImplementation(() => Promise.resolve(NOMINATIM_OK()));
    vi.stubGlobal('fetch', fetchStub);

    const response = await request(app)
      .post('/api/addresses')
      .set('Cookie', userCookie)
      .send({
        street: 'Av. Corrientes',
        number: '4321',
        city: 'CABA',
        postalCode: 'C1043AAZ',
      });

    expect(response.status).toBe(201);
    expect(fetchStub).toHaveBeenCalled();
    expect(Number(response.body.latitude)).toBeCloseTo(-34.6045415, 5);
    expect(Number(response.body.longitude)).toBeCloseTo(-58.3958768, 5);
  });

  it('guarda la dirección aunque el geocoding falle', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('nominatim caído')),
    );

    const response = await request(app)
      .post('/api/addresses')
      .set('Cookie', userCookie)
      .send({
        street: 'Calle Falsa',
        number: '999',
        city: 'CABA',
        postalCode: 'C1043AAZ',
      });

    expect(response.status).toBe(201);
    expect(response.body.latitude).toBeNull();
  });

  it('persiste las coordenadas de la dirección creada en el registro', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        first_name: 'Nuevo',
        last_name: 'Registro',
        phone: '1145555555',
        email: 'nuevocoords@example.com',
        password: 'Password123',
        street: 'Av. Santa Fe',
        number: '2000',
        city: 'CABA',
        postalCode: 'C1060AAZ',
        latitude: -34.5955,
        longitude: -58.3946,
        birth_date: '1990-01-01',
      });

    expect(response.status).toBe(201);

    const created = await User.findOne({ where: { email: 'nuevocoords@example.com' } });
    const address = await Address.findOne({ where: { userId: created!.id, isMain: true } });
    expect(address).not.toBeNull();
    expect(Number(address!.latitude)).toBeCloseTo(-34.5955, 5);
    expect(Number(address!.longitude)).toBeCloseTo(-58.3946, 5);
  });

  it('conserva las coordenadas al editar la dirección sin mandarlas', async () => {
    const address = await Address.create({
      userId: (await User.findOne({ where: { email: 'coords@example.com' } }))!.id,
      street: 'Av. Callao',
      number: '1500',
      city: 'CABA',
      postalCode: 'C1060AAZ',
      latitude: -34.5855,
      longitude: -58.3946,
      isMain: false,
    });

    const response = await request(app)
      .put(`/api/addresses/${address.id}`)
      .set('Cookie', userCookie)
      .send({
        street: 'Av. Callao',
        number: '1500',
        city: 'CABA',
        postalCode: 'C1060AAZ',
        instructions: 'timbre 3B',
      });

    expect(response.status).toBe(200);
    expect(Number(response.body.latitude)).toBeCloseTo(-34.5855, 5);
    expect(Number(response.body.longitude)).toBeCloseTo(-58.3946, 5);
  });

  it('devuelve en el pedido las coordenadas de entrega y de la sucursal asignada', async () => {
    const created = await request(app)
      .post('/api/auth/register')
      .send({
        first_name: 'Ruta',
        last_name: 'Pedido',
        phone: '1147777777',
        email: 'ruta.pedido@example.com',
        password: 'Password123',
        street: 'Av. Santa Fe',
        number: '2000',
        city: 'CABA',
        postalCode: 'C1060AAZ',
        birth_date: '1990-01-01',
      });
    expect(created.status).toBe(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ruta.pedido@example.com', password: 'Password123' });
    const cookie = login.headers['set-cookie'][0];

    const category = await Category.create({ name: 'Rutas', imageUrl: 'http://test.com/c.png' });
    const product = await Product.create({
      name: 'Producto Ruta',
      description: 'Test',
      price: 1000,
      imageUrl: 'http://test.com/p.png',
      stock: 10,
      isAvailable: true,
      categoryId: category.id,
    });

    const order = await request(app)
      .post('/api/orders')
      .set('Cookie', cookie)
      .send({
        items: [{ productId: product.id, quantity: 1 }],
        paymentMethod: 'Efectivo',
        branchId: branch.id,
        deliveryAddress: 'Av. Santa Fe 2000, CABA',
        latitude: -34.5955,
        longitude: -58.3946,
      });

    expect(order.status).toBe(201);
    // Coordenadas de la entrega (para el mapa del seguimiento).
    expect(Number(order.body.data.deliveryLatitude)).toBeCloseTo(-34.5955, 5);
    expect(Number(order.body.data.deliveryLongitude)).toBeCloseTo(-58.3946, 5);
    // Coordenadas de la sucursal asignada (para el marcador de contexto).
    expect(order.body.data.branch.latitude).not.toBeNull();
    expect(order.body.data.branch.longitude).not.toBeNull();
  });
});
