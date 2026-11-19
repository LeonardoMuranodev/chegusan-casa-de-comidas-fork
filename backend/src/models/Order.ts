import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';
import type { OrderDetail } from './OrderDetail';

export class Order extends Model {
  declare id: string;
  declare userId: string | null;
  declare branchId: string;
  declare addressId: string | null;
  declare deliveryAddress: string | null;
  declare deliveryLatitude: number | null;
  declare deliveryLongitude: number | null;
  declare currentStatus: string;
  /** Motivo de cancelación; cadena vacía cuando el pedido no fue cancelado. */
  declare cancellationReason: string;
  /** Observación libre del cliente para todo el pedido; null si no dejó ninguna. */
  declare observations: string | null;
  declare total: number;
  declare discount: number;
  declare paymentMethod: string | null;
  declare creationDate: Date;
  declare estimatedPrepMin: number | null;
  declare estimatedTripMin: number | null;
  declare estimatedDeliveryAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
  /** Asociación `hasMany` cargada con `include: [{ as: 'orderDetails' }]`. */
  declare orderDetails?: OrderDetail[];
}

Order.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    branchId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'branch_id',
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    addressId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    deliveryAddress: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'delivery_address',
    },
    deliveryLatitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
      field: 'delivery_latitude',
      get() {
        return decimalGetter.call(this, 'deliveryLatitude');
      },
    },
    deliveryLongitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
      field: 'delivery_longitude',
      get() {
        return decimalGetter.call(this, 'deliveryLongitude');
      },
    },
    currentStatus: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'Pendiente',
    },
    cancellationReason: {
      type: DataTypes.STRING(250),
      allowNull: false,
      defaultValue: '',
      field: 'cancellation_reason',
    },
    observations: {
      type: DataTypes.STRING(250),
      allowNull: true,
    },
    total: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      get() {
        return decimalGetter.call(this, 'total');
      },
    },
    discount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      get() {
        return decimalGetter.call(this, 'discount');
      },
    },
    paymentMethod: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    creationDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    estimatedPrepMin: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'estimated_prep_min',
    },
    estimatedTripMin: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'estimated_trip_min',
    },
    estimatedDeliveryAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'estimated_delivery_at',
    },
  },
  {
    sequelize,
    modelName: 'Order',
    tableName: 'orders',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['user_id'] }, { fields: ['current_status'] }],
  },
);
