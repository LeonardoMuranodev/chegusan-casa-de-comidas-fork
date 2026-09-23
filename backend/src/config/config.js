const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const baseConfig = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'postgres',
};

module.exports = {
  development: baseConfig,
  production: baseConfig,
};