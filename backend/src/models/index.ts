import { sequelize } from '../config/database';
import { Category } from './Category';
import { Product } from './Product';

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

export { sequelize, Category, Product };