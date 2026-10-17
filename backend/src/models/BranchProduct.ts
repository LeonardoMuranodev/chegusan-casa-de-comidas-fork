import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class BranchProduct extends Model {
  declare id: string;
  declare branchId: string;
  declare productId: string;
  declare stock: number;
  declare minStockAlert: number;
  declare isAvailable: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

BranchProduct.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    branchId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'branch_id',
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'product_id',
      references: { model: 'products', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    minStockAlert: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
      field: 'min_stock_alert',
      validate: { min: 0 },
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_available',
    },
  },
  {
    sequelize,
    modelName: 'BranchProduct',
    tableName: 'branch_products',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['branch_id', 'product_id'] },
      { fields: ['branch_id'] },
      { fields: ['product_id'] },
      { fields: ['stock'] },
    ],
  },
);
