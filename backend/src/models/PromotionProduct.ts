import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class PromotionProduct extends Model {
  declare id: string;
  declare promotionId: string;
  declare productId: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

PromotionProduct.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    promotionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'PromotionProduct',
    tableName: 'promotion_products',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['promotion_id'] },
      { fields: ['product_id'] },
      {
        unique: true,
        fields: ['promotion_id', 'product_id'],
        name: 'promotion_products_promotion_product_unique',
      },
    ],
  },
);