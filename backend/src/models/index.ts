import { Coupon } from './Coupon';
import { SystemSetting } from './SystemSetting';
import { Notification } from './Notification';
import { sequelize } from '../config/database';
import { Branch } from './Branch';
import { BranchProduct } from './BranchProduct';
import { BranchSchedule } from './BranchSchedule';
import { Category } from './Category';
import { Product } from './Product';
import { ProductOption } from './ProductOption';
import { ProductIngredient } from './ProductIngredient';
import { Ingredient } from './Ingredient';
import { BranchIngredient } from './BranchIngredient';
import { OrderDetailIngredient } from './OrderDetailIngredient';
import { Order } from './Order';
import { OrderDetail } from './OrderDetail';
import { OrderDetailCustomization } from './OrderDetailCustomization';
import { OrderPromotion } from './OrderPromotion';
import { StatusHistory } from './StatusHistory';
import { Role } from './Role';
import { User } from './User';
import { Promotion } from './Promotion';
import { PromotionProduct } from './PromotionProduct';
import { Claim } from './Claim';
import { Address } from './Address';
import { OrderStatus } from './OrderStatus';
import { OrderStatusTransition } from './OrderStatusTransition';

OrderStatus.hasMany(OrderStatusTransition, {
  foreignKey: 'fromStatusId',
  as: 'outgoingTransitions',
  onDelete: 'CASCADE',
});
OrderStatusTransition.belongsTo(OrderStatus, { foreignKey: 'fromStatusId', as: 'fromStatus' });

OrderStatus.hasMany(OrderStatusTransition, {
  foreignKey: 'toStatusId',
  as: 'incomingTransitions',
  onDelete: 'CASCADE',
});
OrderStatusTransition.belongsTo(OrderStatus, { foreignKey: 'toStatusId', as: 'toStatus' });

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

Order.hasMany(OrderDetail, { foreignKey: 'orderId', as: 'orderDetails' });
OrderDetail.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Product.hasMany(OrderDetail, { foreignKey: 'productId', as: 'orderDetails' });
OrderDetail.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Product.hasMany(ProductOption, { foreignKey: 'productId', as: 'options', onDelete: 'CASCADE' });
ProductOption.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// ─── Ingredientes y recetas ───────────────────────────────────────────────
Ingredient.hasMany(BranchIngredient, {
  foreignKey: 'ingredientId',
  as: 'branchStocks',
  onDelete: 'CASCADE',
});
BranchIngredient.belongsTo(Ingredient, { foreignKey: 'ingredientId', as: 'ingredient' });

Branch.hasMany(BranchIngredient, {
  foreignKey: 'branchId',
  as: 'ingredientStocks',
  onDelete: 'CASCADE',
});
BranchIngredient.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

Product.hasMany(ProductIngredient, {
  foreignKey: 'productId',
  as: 'recipe',
  onDelete: 'CASCADE',
});
ProductIngredient.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Ingredient.hasMany(ProductIngredient, {
  foreignKey: 'ingredientId',
  as: 'productRecipes',
  onDelete: 'RESTRICT',
});
ProductIngredient.belongsTo(Ingredient, { foreignKey: 'ingredientId', as: 'ingredient' });

ProductOption.belongsTo(Ingredient, { foreignKey: 'ingredientId', as: 'ingredient' });
Ingredient.hasMany(ProductOption, { foreignKey: 'ingredientId', as: 'options' });

OrderDetail.hasMany(OrderDetailIngredient, {
  foreignKey: 'orderDetailId',
  as: 'ingredientSnapshot',
  onDelete: 'CASCADE',
});
OrderDetailIngredient.belongsTo(OrderDetail, { foreignKey: 'orderDetailId', as: 'orderDetail' });

OrderDetail.hasMany(OrderDetailCustomization, { foreignKey: 'orderDetailId', as: 'customizations' });
OrderDetailCustomization.belongsTo(OrderDetail, { foreignKey: 'orderDetailId', as: 'orderDetail' });

Order.hasMany(StatusHistory, { foreignKey: 'orderId', as: 'statusHistories' });
StatusHistory.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Order.hasMany(OrderPromotion, { foreignKey: 'orderId', as: 'appliedPromotions', onDelete: 'CASCADE' });
OrderPromotion.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
OrderPromotion.belongsTo(Promotion, { foreignKey: 'promotionId', as: 'promotion' });
Promotion.hasMany(OrderPromotion, { foreignKey: 'promotionId', as: 'orderPromotions' });

Branch.hasMany(BranchSchedule, { foreignKey: 'branchId', as: 'schedules', onDelete: 'CASCADE' });
BranchSchedule.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

Branch.hasMany(User, { foreignKey: 'branchId', as: 'users' });
User.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

Branch.belongsTo(User, { foreignKey: 'regionalAdminId', as: 'regionalAdmin' });
User.hasMany(Branch, { foreignKey: 'regionalAdminId', as: 'managedBranches' });

Branch.hasMany(Order, { foreignKey: 'branchId', as: 'orders' });
Order.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });

Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Claim, { foreignKey: 'userId', as: 'claims' });
Claim.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Branch.hasMany(Claim, { foreignKey: 'branchId', as: 'claims' });
Claim.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

User.hasMany(Address, { foreignKey: 'userId', as: 'addresses', onDelete: 'CASCADE' });
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });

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

Branch.hasMany(Promotion, { foreignKey: 'branchId', as: 'promotions' });
Promotion.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

// BranchProduct: relación N:M entre Branch y Product con atributos extra
Branch.hasMany(BranchProduct, { foreignKey: 'branchId', as: 'branchProducts', onDelete: 'CASCADE' });
BranchProduct.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

Product.hasMany(BranchProduct, { foreignKey: 'productId', as: 'branchProducts', onDelete: 'CASCADE' });
BranchProduct.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

Branch.belongsToMany(Product, {
  through: BranchProduct,
  foreignKey: 'branchId',
  otherKey: 'productId',
  as: 'stockedProducts',
});
Product.belongsToMany(Branch, {
  through: BranchProduct,
  foreignKey: 'productId',
  otherKey: 'branchId',
  as: 'stockedBranches',
});


// Relaciones de Notificaciones
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Branch.hasMany(Notification, { foreignKey: 'branchId', as: 'notifications' });
Notification.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

// Relaciones de Cupones
Coupon.hasMany(OrderPromotion, { foreignKey: 'couponId', as: 'orderPromotions' });
OrderPromotion.belongsTo(Coupon, { foreignKey: 'couponId', as: 'coupon' });
Branch.hasMany(Coupon, { foreignKey: 'branchId', as: 'coupons' });
Coupon.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });

export {
  Coupon,
  SystemSetting,
  Notification,
  sequelize,
  Branch,
  BranchProduct,
  BranchSchedule,
  Category,
  Product,
  ProductOption,
  ProductIngredient,
  Ingredient,
  BranchIngredient,
  OrderDetailIngredient,
  Order,
  OrderDetail,
  OrderDetailCustomization,
  OrderPromotion,
  StatusHistory,
  Role,
  User,
  Promotion,
  PromotionProduct,
  Claim,
  Address,
  OrderStatus,
  OrderStatusTransition,
};
