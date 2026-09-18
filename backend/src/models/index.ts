import { sequelize } from '../config/database';
import { Category } from './Category';
import { Product } from './Product';
import { Order } from './Order';
import { OrderDetail } from './OrderDetail';
import { StatusHistory } from './StatusHistory';
import { Role } from './Role';

import { User } from './User';
import { Promotion } from './Promotion';
import { PromotionProduct } from './PromotionProduct';

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

Order.hasMany(OrderDetail, { foreignKey: 'orderId', as: 'orderDetails' });
OrderDetail.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Product.hasMany(OrderDetail, { foreignKey: 'productId', as: 'orderDetails' });
OrderDetail.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Order.hasMany(StatusHistory, { foreignKey: 'orderId', as: 'statusHistories' });
StatusHistory.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });

Promotion.belongsToMany(Product, {
  through: PromotionProduct,
  foreignKey: 'promotionId',
  otherKey: 'productId',
  as: 'products',
});
Product.belongsToMany(Promotion, {
  through: PromotionProduct,
  foreignKey: 'productId',
  otherKey: 'promotionId',
  as: 'promotions',
});

export {
  sequelize,
  Category,
  Product,
  Order,
  OrderDetail,
  StatusHistory,
  Role,
  User,
  Promotion,
  PromotionProduct,
};