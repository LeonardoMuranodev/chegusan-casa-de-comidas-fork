import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch } from '../models/index';
import bcrypt from 'bcryptjs';

describe('Auth Controller Tests', () => {
  let userCookie: string;

  beforeAll(async () => {
    // Ensure database is clean
    await sequelize.sync({ force: true });

    // Seed required data for the test user
    const role = await Role.create({ name: 'Encargado Auth' });
    const branch = await Branch.create({ 
      name: 'Test Branch Auth', 
      street: 'Test', 
      number: '123',
      city: 'Test City',
      phone: '1234567890', 
      imageUrl: 'http://test.com/image.png', 
      isActive: true 
    });

    // Create a test user
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'test@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully with correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Password123!'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('email');
      expect(response.body.email).toBe('test@example.com');
      
      // Check for cookies
      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      userCookie = cookies[0]; // Save for authenticated requests if needed
    });

    it('should fail with incorrect password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword!'
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    it('should return 200 generic message even if email does not exist', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({
          email: 'notexists@example.com'
        });

      // Debe prevenir enumeración de usuarios
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message');
    });

    it('should process existing user email without leaking information', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({
          email: 'test@example.com'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message');
    });
  });
});
