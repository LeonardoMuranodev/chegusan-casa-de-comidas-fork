import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../index';
import {
  sequelize,
  Branch,
  Role,
  User,
  Notification,
} from '../models/index';

const BRANCH_ID = '11111111-1111-1111-1111-111111111111';

let adminCookie: string;
let clientCookie: string;
let adminUser: User;
let clientUser: User;

describe('Notifications Endpoints & Logic Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });

    await Branch.create({
      id: BRANCH_ID,
      name: 'Sucursal Centro',
      street: 'Av. Corrientes',
      number: '1000',
      city: 'CABA',
      phone: '1140001000',
      imageUrl: 'http://test.com/centro.png',
      latitude: -34.6037,
      longitude: -58.3816,
      isActive: true,
    });

    const password = await bcrypt.hash('Password123!', 10);
    const adminRole = await Role.create({ name: 'administrador' });
    const clientRole = await Role.create({ name: 'usuario' });

    adminUser = await User.create({
      first_name: 'Admin',
      last_name: 'Notif',
      email: 'admin.notif@example.com',
      password,
      phone: '1111111111',
      active: true,
      roleId: adminRole.id,
      branchId: BRANCH_ID,
    });

    clientUser = await User.create({
      first_name: 'Client',
      last_name: 'Notif',
      email: 'client.notif@example.com',
      password,
      phone: '2222222222',
      active: true,
      roleId: clientRole.id,
      branchId: BRANCH_ID,
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin.notif@example.com',
      password: 'Password123!',
    });
    adminCookie = adminLogin.headers['set-cookie'][0];

    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'client.notif@example.com',
      password: 'Password123!',
    });
    clientCookie = clientLogin.headers['set-cookie'][0];
  });

  beforeEach(async () => {
    await Notification.destroy({ where: {} });
  });

  it('GET /api/notifications para Admin devuelve notificaciones con role=administrador', async () => {
    await Notification.create({
      title: 'Nuevo Pedido #1234',
      message: 'Ingresó un pedido por $12.000.',
      type: 'order_new',
      role: 'administrador',
      isRead: false,
    });

    await Notification.create({
      title: 'Pedido Usuario',
      message: 'Tu pedido está listo.',
      type: 'order_status',
      userId: clientUser.id,
      isRead: false,
    });

    const res = await request(app)
      .get('/api/notifications')
      .set('Cookie', adminCookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Nuevo Pedido #1234');
    expect(res.body.unreadCount).toBe(1);
  });

  it('GET /api/notifications para Cliente devuelve solo sus notificaciones y promociones públicas', async () => {
    await Notification.create({
      title: 'Tu Pedido #1234',
      message: 'Tu pedido está en camino.',
      type: 'order_status',
      userId: clientUser.id,
      isRead: false,
    });

    await Notification.create({
      title: '¡Nueva Promo 20%!',
      message: 'Descuento especial en combos.',
      type: 'promotion',
      userId: null,
      role: null,
      isRead: false,
    });

    await Notification.create({
      title: 'Stock Bajo Muzza',
      message: 'Quedan 2 unidades.',
      type: 'stock_alert',
      role: 'administrador',
      isRead: false,
    });

    const res = await request(app)
      .get('/api/notifications')
      .set('Cookie', clientCookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.unreadCount).toBe(2);
  });

  it('PATCH /api/notifications/:id/read marca una notificación como leída', async () => {
    const notif = await Notification.create({
      title: 'Tu Pedido #9999',
      message: 'En preparación.',
      type: 'order_status',
      userId: clientUser.id,
      isRead: false,
    });

    const res = await request(app)
      .patch(`/api/notifications/${notif.id}/read`)
      .set('Cookie', clientCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.isRead).toBe(true);

    const check = await Notification.findByPk(notif.id);
    expect(check?.isRead).toBe(true);
  });

  it('PATCH /api/notifications/read-all marca todas las notificaciones pendientes del usuario como leídas', async () => {
    await Notification.create({
      title: 'Notif 1',
      message: 'M1',
      type: 'order_status',
      userId: clientUser.id,
      isRead: false,
    });
    await Notification.create({
      title: 'Notif 2',
      message: 'M2',
      type: 'order_status',
      userId: clientUser.id,
      isRead: false,
    });

    const res = await request(app)
      .patch('/api/notifications/read-all')
      .set('Cookie', clientCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const listRes = await request(app)
      .get('/api/notifications')
      .set('Cookie', clientCookie);

    expect(listRes.body.unreadCount).toBe(0);
    expect(listRes.body.data.every((n: any) => n.isRead)).toBe(true);
  });

  it('Rechaza acceso sin autenticación a /api/notifications', async () => {
    const res = await request(app).get('/api/notifications');
    expect(res.status).toBe(401);
  });
});
