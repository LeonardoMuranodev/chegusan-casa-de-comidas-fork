import { afterAll, beforeAll } from 'vitest';
import { sequelize } from '../models/index';
import { installExternalFetchGuard } from './externalFetchGuard';

let restoreFetch: (() => void) | undefined;

beforeAll(async () => {
  restoreFetch = installExternalFetchGuard();

  // Cinturón de seguridad: `sync({ force: true })` borra TODAS las tablas. Con
  // NODE_ENV distinto de 'test' la conexión apuntaría a la base principal
  // (app_pizza) y la vaciaría. Abortamos antes de destruir datos reales.
  if (process.env.NODE_ENV !== 'test') {
    throw new Error(
      "Los tests deben correr con NODE_ENV=test (usan app_pizza_test). " +
        "Abortado para no vaciar la base principal.",
    );
  }
  // Sync all models with force: true to have a clean database before tests
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  restoreFetch?.();
  // Close database connection after all tests
  await sequelize.close();
});
