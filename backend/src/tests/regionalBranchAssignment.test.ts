import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import { Branch, Role, User, sequelize } from '../models';

const FREE_BRANCH_ID = '88888888-8888-8888-8888-888888888888';
const TAKEN_BRANCH_ID = '99999999-9999-9999-9999-999999999999';

let adminCookie: string;
let regionalRoleId: string;

const createBranch = (id: string, name: string) =>
  Branch.create({
    id,
    name,
    street: 'Test',
    number: '123',
    city: 'Test City',
    phone: '1234567890',
    imageUrl: 'http://test.com/image.png',
    isActive: true,
  });

const regionalPayload = (email: string, branchId: string) => ({
  first_name: 'Nuevo',
  last_name: 'Regional',
  phone: '1234567890',
  email,
  password: 'Password123!',
  roleId: regionalRoleId,
  branchId,
  birth_date: '1990-01-01',
});

describe('Asignación de administrador regional por sucursal', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await createBranch(FREE_BRANCH_ID, 'Sucursal Libre');
    await createBranch(TAKEN_BRANCH_ID, 'Sucursal Ocupada');

    const adminRole = await Role.create({ name: 'administrador' });
    const regionalRole = await Role.create({ name: 'administrador regional' });
    regionalRoleId = regionalRole.id;

    const password = await bcrypt.hash('Password123!', 10);
    const existingRegional = await User.create({
      first_name: 'Carlos',
      last_name: 'Regional',
      phone: '1234567890',
      email: 'regional-existente@example.com',
      password,
      roleId: regionalRole.id,
      branchId: TAKEN_BRANCH_ID,
      isActive: true,
    });
    await Branch.update(
      { regionalAdminId: existingRegional.id },
      { where: { id: TAKEN_BRANCH_ID } },
    );

    await User.create({
      first_name: 'Admin',
      last_name: 'General',
      phone: '1234567890',
      email: 'admin-regional-test@example.com',
      password,
      roleId: adminRole.id,
      branchId: FREE_BRANCH_ID,
      isActive: true,
    });

    const login = await request(app).post('/api/auth/login').send({
      email: 'admin-regional-test@example.com',
      password: 'Password123!',
    });
    adminCookie = login.headers['set-cookie'][0];
  });

  it('excluye sucursales con administrador regional del listado', async () => {
    const response = await request(app).get(
      '/api/branches?withoutRegionalAdmin=true',
    );

    expect(response.status).toBe(200);
    const ids = response.body.data.map((branch: { id: string }) => branch.id);
    expect(ids).toContain(FREE_BRANCH_ID);
    expect(ids).not.toContain(TAKEN_BRANCH_ID);
  });

  it('rechaza crear un administrador regional en una sucursal ocupada', async () => {
    const response = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send(regionalPayload('nuevo-ocupada@example.com', TAKEN_BRANCH_ID));

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('BRANCH_ALREADY_HAS_REGIONAL_ADMIN');
  });

  it('marca la sucursal como ocupada al crear un administrador regional', async () => {
    const response = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send(regionalPayload('nuevo-libre@example.com', FREE_BRANCH_ID));

    expect(response.status).toBe(201);
    const createdId = response.body.data.id;

    const branch = await Branch.findByPk(FREE_BRANCH_ID);
    expect(branch?.regionalAdminId).toBe(createdId);

    const list = await request(app).get(
      '/api/branches?withoutRegionalAdmin=true',
    );
    const ids = list.body.data.map((item: { id: string }) => item.id);
    expect(ids).not.toContain(FREE_BRANCH_ID);
  });
});
