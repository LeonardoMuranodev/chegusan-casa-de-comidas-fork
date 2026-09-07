import { sequelize } from '../config/database';
import { Category } from './Category';
import { Product } from './Product';
import { Order } from './Order';
import { OrderDetail } from './OrderDetail';
import { StatusHistory } from './StatusHistory';

import { User } from './User';

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

Order.hasMany(OrderDetail, { foreignKey: 'orderId', as: 'orderDetails' });
OrderDetail.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Product.hasMany(OrderDetail, { foreignKey: 'productId', as: 'orderDetails' });
OrderDetail.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Order.hasMany(StatusHistory, { foreignKey: 'orderId', as: 'statusHistories' });
StatusHistory.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

export { sequelize, Category, Product, Order, OrderDetail, StatusHistory, User };