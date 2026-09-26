const { Address } = require('./backend/src/models/Address');
const { sequelize } = require('./backend/src/config/database');
async function test() {
  await sequelize.authenticate();
  const address = await Address.findOne();
  console.log('address.userId:', address.userId);
  console.log('address.dataValues.userId:', address.dataValues.userId);
  console.log('address.user_id:', address.user_id);
  console.log('address.dataValues.user_id:', address.dataValues.user_id);
  process.exit(0);
}
test();
