import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch, Category, Product } from '../models/index';
import bcrypt from 'bcryptjs';

describe('Order Controller Tests', () => {
  let userCookie: string;
  let testUserId: string;
  let testBranchId: string;
  let testProductId: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const role = await Role.create({ name: 'usuario' });
    const branch = await Branch.create({ 
      name: 'Test Branch Order', 
      street: 'Test', 
      number: '123',
      city: 'Test City',
      phone: '1234567890', 
      imageUrl: 'http://test.com/image.png', 
      isActive: true 
    });
    testBranchId = branch.id;

    const category = await Category.create({ name: 'Pizzas', imageUrl: 'http://test.com/cat.png' });
    const product = await Product.create({ 
      name: 'Pizza Test', 
      description: 'Test', 
      price: 1000, 
      imageUrl: 'http://test.com/image.png', 
      isAvailable: true, 
      categoryId: category.id 
    });
    testProductId = product.id;

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const user = await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'orderuser@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });
    testUserId = user.id;

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'orderuser@example.com',
      password: 'Password123!'
    });
    userCookie = loginRes.headers['set-cookie'][0];
  });

  describe('POST /api/orders', () => {
    it('should create an order successfully', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          deliveryMethod: 'Retiro en Tienda',
          total: 1000,
          items: [
            {
              productId: testProductId,
              quantity: 1,
              observations: 'Sin cebolla'
            }
          ]
        });

      expect(response.status).toBe(201);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.currentStatus).toBe('Confirmado');
    });

    it('should fail if details are missing', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Cookie', userCookie)
        .send({
          branchId: testBranchId,
          paymentMethod: 'Efectivo',
          deliveryMethod: 'Retiro en Tienda',
          total: 1000,
          items: []
        });

      expect(response.status).toBe(400);
    });
  });
});
