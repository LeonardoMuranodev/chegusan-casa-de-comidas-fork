import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class StatusHistory extends Model {
  declare id: string;
  declare orderId: string | null;
  declare status: string;
  declare dateTime: Date;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

StatusHistory.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    // TODO(Rodri): cambiar a allowNull:false cuando exista orders
    orderId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    dateTime: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'StatusHistory',
    tableName: 'status_histories',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['order_id'] }, { fields: ['status'] }],
  },
);
