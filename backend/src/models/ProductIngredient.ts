import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

/**
 * Receta de un producto: qué ingredientes lo componen y en qué cantidad.
 * `quantity` está en la unidad de conteo del ingrediente (entero > 0).
 */
export class ProductIngredient extends Model {
  declare id: string;
  declare productId: string;
  declare ingredientId: string;
  declare quantity: number;
  declare sortOrder: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

ProductIngredient.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'product_id',
      references: { model: 'products', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    ingredientId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'ingredient_id',
      references: { model: 'ingredients', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 },
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'sort_order',
    },
  },
  {
    sequelize,
    modelName: 'ProductIngredient',
    tableName: 'product_ingredients',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['product_id', 'ingredient_id'] },
      { fields: ['product_id'] },
      { fields: ['ingredient_id'] },
    ],
  },
);
