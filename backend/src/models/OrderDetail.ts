import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class OrderDetail extends Model {
  declare id: string;
  declare orderId: string;
  declare productId: string;
  declare quantity: number;
  declare unitPrice: number;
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
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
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
