import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../index';
import { sequelize, User, Role, Branch } from '../models/index';
import bcrypt from 'bcryptjs';

describe('Claim Controller Tests', () => {
  let userCookie: string;
  let testUserId: string;
  let testBranchId: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const role = await Role.create({ name: 'Cliente Claim' });
    const branch = await Branch.create({ 
      name: 'Test Branch Claim', 
      street: 'Test', 
      number: '123',
      city: 'Test City',
      phone: '1234567890', 
      imageUrl: 'http://test.com/image.png', 
      isActive: true 
    });
    testBranchId = branch.id;

    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const user = await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'claimuser@example.com',
      password: hashedPassword,
      phone: '1234567890',
      active: true,
      roleId: role.id,
      branchId: branch.id,
    });
    testUserId = user.id;

    // Login to get cookie
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'claimuser@example.com',
      password: 'Password123!'
    });
    userCookie = loginRes.headers['set-cookie'][0];
  });

  describe('POST /api/claims', () => {
    it('should create a claim with valid data', async () => {
      const response = await request(app)
        .post('/api/claims')
        .set('Cookie', userCookie)
        .send({
          type: 'CALIDAD_ALIMENTOS',
          subject: 'Pedido frío',
          description: 'La pizza llegó completamente fría',
          orderNumber: null
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('claim');
      expect(response.body.claim.subject).toBe('Pedido frío');
    });

    it('should fail if missing required fields', async () => {
      const response = await request(app)
        .post('/api/claims')
        .set('Cookie', userCookie)
        .send({
          subject: 'Solo titulo',
        });

      expect(response.status).toBe(400);
    });
  });
});
