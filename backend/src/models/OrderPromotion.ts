import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class OrderPromotion extends Model {
  declare id: string;
  declare orderId: string;
  declare promotionId: string | null;
  declare couponId: string | null;
  declare promotionName: string;
  declare promotionType: string;
  declare discountPercent: number | null;
  declare discountAmount: number;
  declare source: 'line' | 'combo' | 'birthday' | 'coupon';
  declare units: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderPromotion.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'order_id',
      references: { model: 'orders', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    promotionId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'promotion_id',
      references: { model: 'promotions', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    couponId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'coupon_id',
      references: { model: 'coupons', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    promotionName: {
      type: DataTypes.STRING(150),
      allowNull: false,
      field: 'promotion_name',
    },
    promotionType: {
      type: DataTypes.STRING(30),
      allowNull: false,
      field: 'promotion_type',
    },
    discountPercent: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'discount_percent',
    },
    discountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      field: 'discount_amount',
      get() {
        return decimalGetter.call(this, 'discountAmount');
      },
    },
    source: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    units: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    modelName: 'OrderPromotion',
    tableName: 'order_promotions',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['order_id'] }, { fields: ['promotion_id'] }],
  },
);
