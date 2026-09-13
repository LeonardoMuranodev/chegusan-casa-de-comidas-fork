import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class Order extends Model {
  declare id: string;
  declare userId: string | null;
  declare branchId: string | null;
  declare addressId: string | null;
  declare currentStatus: string;
  declare total: number;
  declare paymentMethod: string | null;
  declare creationDate: Date;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Order.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    // TODO(Rodri): cambiar a allowNull:false cuando se cree users/branches/addresses
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    branchId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    addressId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    currentStatus: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'Pendiente',
    },
    total: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      get() {
        return decimalGetter.call(this, 'total');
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
