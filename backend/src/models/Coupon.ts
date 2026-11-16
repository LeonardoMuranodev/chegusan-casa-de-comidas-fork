import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';
import type { Branch } from './Branch';

export class Coupon extends Model {
  declare id: string;
  declare code: string;
  declare description: string | null;
  declare branchId: string | null;
  declare readonly branch?: Branch;
  declare discountType: 'percentage' | 'fixed';
  declare discountValue: number;
  declare minOrderAmount: number;
  declare maxUsesGlobal: number | null;
  declare currentUses: number;
  declare maxUsesPerUser: number;
  declare startDate: string | null;
  declare endDate: string | null;
  declare isActive: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Coupon.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    branchId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'branch_id',
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    discountType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'percentage',
      field: 'discount_type',
    },
    discountValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'discount_value',
      get() {
        return decimalGetter.call(this, 'discountValue');
      },
    },
    minOrderAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      field: 'min_order_amount',
      get() {
        return decimalGetter.call(this, 'minOrderAmount');
      },
    },
    maxUsesGlobal: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'max_uses_global',
    },
    currentUses: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'current_uses',
    },
    maxUsesPerUser: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      field: 'max_uses_per_user',
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: 'start_date',
    },
    endDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: 'end_date',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
  },
  {
    sequelize,
    modelName: 'Coupon',
    tableName: 'coupons',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['code'], unique: true }, { fields: ['is_active'] }],
  },
);
