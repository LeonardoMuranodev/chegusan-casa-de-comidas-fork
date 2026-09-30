import { afterAll, beforeAll } from 'vitest';
import { sequelize } from '../models/index';

beforeAll(async () => {
  // Sync all models with force: true to have a clean database before tests
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  // Close database connection after all tests
  await sequelize.close();
});
