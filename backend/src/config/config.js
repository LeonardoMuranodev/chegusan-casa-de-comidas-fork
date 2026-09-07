require('dotenv').config();

const baseConfig = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'postgres',
};

module.exports = {
  development: baseConfig,
  production: baseConfig,
};