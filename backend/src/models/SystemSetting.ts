import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class SystemSetting extends Model {
  declare id: number;
  declare deliveryBaseCost: number;
  declare freeDeliveryThreshold: number | null;
  declare minOrderAmount: number;
  declare maxOrderAmount: number;
  declare maxItemsPerOrder: number;
  declare maxCoverageKm: number;
  declare basePrepTimeMinutes: number;
  declare storePaused: boolean;
  declare storePausedMessage: string;
  declare promotionStrategy: 'BEST_BENEFIT' | 'STACKABLE';
  declare maxOrderDiscountPercent: number;
  declare birthdayDiscountEnabled: boolean;
  declare birthdayDiscountType: 'percentage' | 'fixed';
  declare birthdayDiscountValue: number;
  declare birthdayValidityDays: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

SystemSetting.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      defaultValue: 1,
      allowNull: false,
    },
    deliveryBaseCost: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 1500.00,
      field: 'delivery_base_cost',
      get() {
        return decimalGetter.call(this, 'deliveryBaseCost');
      },
    },
    freeDeliveryThreshold: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: 25000.00,
      field: 'free_delivery_threshold',
      get() {
        return decimalGetter.call(this, 'freeDeliveryThreshold');
      },
    },
    minOrderAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 5000.00,
      field: 'min_order_amount',
      get() {
        return decimalGetter.call(this, 'minOrderAmount');
      },
    },
    maxOrderAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 150000.00,
      field: 'max_order_amount',
      get() {
        return decimalGetter.call(this, 'maxOrderAmount');
      },
    },
    maxItemsPerOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 25,
      field: 'max_items_per_order',
    },
    maxCoverageKm: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      defaultValue: 10.00,
      field: 'max_coverage_km',
      get() {
        return decimalGetter.call(this, 'maxCoverageKm');
      },
    },
    basePrepTimeMinutes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 25,
      field: 'base_prep_time_minutes',
    },
    storePaused: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'store_paused',
    },
    storePausedMessage: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: 'En este momento no estamos tomando pedidos.',
      field: 'store_paused_message',
    },
    promotionStrategy: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'BEST_BENEFIT',
      field: 'promotion_strategy',
    },
    maxOrderDiscountPercent: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 50,
      field: 'max_order_discount_percent',
    },
    birthdayDiscountEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'birthday_discount_enabled',
    },
    birthdayDiscountType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'percentage',
      field: 'birthday_discount_type',
    },
    birthdayDiscountValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 20.00,
      field: 'birthday_discount_value',
      get() {
        return decimalGetter.call(this, 'birthdayDiscountValue');
      },
    },
    birthdayValidityDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 3,
      field: 'birthday_validity_days',
    },
  },
  {
    sequelize,
    modelName: 'SystemSetting',
    tableName: 'system_settings',
    underscored: true,
    timestamps: true,
  },
);
