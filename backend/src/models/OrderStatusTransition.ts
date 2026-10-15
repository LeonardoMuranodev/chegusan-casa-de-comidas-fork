import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

/** Transición válida entre dos estados de pedido configurados. */
export class OrderStatusTransition extends Model {
  declare id: string;
  declare fromStatusId: string;
  declare toStatusId: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderStatusTransition.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    fromStatusId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'from_status_id',
      references: { model: 'order_statuses', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    toStatusId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'to_status_id',
      references: { model: 'order_statuses', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
  },
  {
    sequelize,
    modelName: 'OrderStatusTransition',
    tableName: 'order_status_transitions',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['from_status_id'] },
      { fields: ['to_status_id'] },
      { fields: ['from_status_id', 'to_status_id'], unique: true },
    ],
  },
);
