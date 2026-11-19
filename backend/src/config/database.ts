import { Sequelize } from 'sequelize';
import { env } from './env';

const sequelize = new Sequelize(env.databaseUrl, {
  dialect: 'postgres',
  logging: false,
  pool: env.isTest
    ? undefined
    : {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000,
      },
});

export { sequelize };
