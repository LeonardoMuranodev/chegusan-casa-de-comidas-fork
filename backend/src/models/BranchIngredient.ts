import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

/**
 * Stock de un ingrediente en una sucursal. Es la única fuente de stock real
 * del sistema: el stock de un producto se deriva de la receta + estas filas.
 *
 * `isAvailable = false` pausa el ingrediente en esa sucursal (todos los
 * productos que lo usan quedan sin stock ahí) sin perder el stock cargado.
 */
export class BranchIngredient extends Model {
  declare id: string;
  declare branchId: string;
  declare ingredientId: string;
  declare stock: number;
  declare minStockAlert: number;
  declare isAvailable: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

BranchIngredient.init(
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
    ingredientId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'ingredient_id',
      references: { model: 'ingredients', key: 'id' },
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
    modelName: 'BranchIngredient',
    tableName: 'branch_ingredients',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['branch_id', 'ingredient_id'] },
      { fields: ['branch_id'] },
      { fields: ['ingredient_id'] },
      { fields: ['stock'] },
    ],
  },
);
