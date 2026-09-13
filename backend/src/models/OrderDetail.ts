import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class OrderDetail extends Model {
  declare id: string;
  declare orderId: string | null;
  declare productId: string | null;
  declare quantity: number;
  declare unitPrice: number;
  declare observations: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderDetail.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    // TODO(Rodri): cambiar a allowNull:false cuando existan orders/products
    orderId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      get() {
        return decimalGetter.call(this, 'unitPrice');
      },
    },
    observations: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'OrderDetail',
    tableName: 'order_details',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['order_id'] }, { fields: ['product_id'] }],
  },
);
