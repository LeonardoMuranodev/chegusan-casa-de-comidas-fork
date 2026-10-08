import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

let sequelize: Sequelize;

if (process.env.NODE_ENV === 'test') {
  // La URL de test sale del entorno para no dejar credenciales fijas en el código.
  // Si no esta definida, se reconstruye desde las piezas sueltas, que es lo que
  // permite apuntar a un Postgres local con otra contraseña sin tocar el repo.
  const testUrl =
    process.env.TEST_DATABASE_URL ??
    `postgresql://${encodeURIComponent(process.env.PGUSER ?? 'postgres')}:${encodeURIComponent(process.env.PGPASSWORD ?? 'postgres')}@${process.env.PGHOST ?? 'localhost'}:${process.env.PGPORT ?? '5432'}/app_pizza_test`;

  sequelize = new Sequelize(testUrl, {
    dialect: 'postgres',
    logging: false,
  });
} else {
  const databaseUrl =
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/app_pizza';

  sequelize = new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  });
}

export { sequelize };