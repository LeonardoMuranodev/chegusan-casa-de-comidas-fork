import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { sequelize, Branch, Role, User } from '../models/index';

const BRANCH_ID = '44444444-4444-4444-4444-444444444444';
const BASE_ROLES = ['administrador', 'delivery', 'usuario'];

let adminCookie: string;
let clientCookie: string;

describe('Roles API', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Roles',
      street: 'Test',
      number: '123',
      city: 'Test City',
      phone: '1234567890',
      imageUrl: 'http://test.com/image.png',
      isActive: true,
    });

    const adminRole = await Role.create({ name: 'administrador' });
    const clientRole = await Role.create({ name: 'usuario' });
    await Role.create({ name: 'delivery' });

    const password = await bcrypt.hash('Password123!', 10);

    await User.create({
      first_name: 'Test',
      last_name: 'Admin',
      email: 'rolesadmin@example.com',
      password,
      phone: '1234567891',
      isActive: true,
      roleId: adminRole.id,
      branchId: BRANCH_ID,
    });

    await User.create({
      first_name: 'Test',
      last_name: 'Cliente',
      email: 'rolesclient@example.com',
      password,
      phone: '1234567892',
      isActive: true,
      roleId: clientRole.id,
      branchId: BRANCH_ID,
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'rolesadmin@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'rolesclient@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];
  });

  it('lista los roles base para un administrador', async () => {
    const response = await request(app)
      .get('/api/admin/roles')
      .set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(
      (response.body.data as Array<{ name: string }>)
        .map((role) => role.name)
        .sort(),
    ).toEqual(BASE_ROLES);
  });

  it('rechaza el listado para un cliente', async () => {
    const response = await request(app)
      .get('/api/admin/roles')
      .set('Cookie', clientCookie);

    expect(response.status).toBe(403);
  });

  it('exige sesión para listar los roles', async () => {
    const response = await request(app).get('/api/admin/roles');

    expect(response.status).toBe(401);
  });

  it('no expone la creación de roles', async () => {
    const response = await request(app)
      .post('/api/admin/roles')
      .set('Cookie', adminCookie)
      .send({ name: 'repartidor' });

    expect(response.status).toBe(404);
  });

  it('no expone el renombrado de roles', async () => {
    const role = await Role.findOne({ where: { name: 'administrador' } });

    const response = await request(app)
      .patch(`/api/admin/roles/${role!.id}`)
      .set('Cookie', adminCookie)
      .send({ name: 'admin' });

    expect(response.status).toBe(404);
    // El rol sigue existiendo con su nombre original.
    expect((await Role.findByPk(role!.id))?.name).toBe('administrador');
  });

  it('no expone la eliminación de roles', async () => {
    const role = await Role.findOne({ where: { name: 'delivery' } });

    const response = await request(app)
      .delete(`/api/admin/roles/${role!.id}`)
      .set('Cookie', adminCookie);

    expect(response.status).toBe(404);
    expect(await Role.findByPk(role!.id)).not.toBeNull();
  });
});
