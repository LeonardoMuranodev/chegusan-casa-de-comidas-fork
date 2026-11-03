import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

/**
 * Catálogo global de ingredientes. El stock no vive acá: vive por sucursal en
 * `branch_ingredients`. `unit` es solo la etiqueta de conteo que se muestra al
 * admin y al cliente (medallón, feta, porción, unidad, botella, ...).
 */
export class Ingredient extends Model {
  declare id: string;
  declare name: string;
  declare unit: string;
  declare isActive: boolean;
  declare minStockAlertDefault: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Ingredient.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    unit: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'unidad',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
    minStockAlertDefault: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
      field: 'min_stock_alert_default',
      validate: { min: 0 },
    },
  },
  {
    sequelize,
    modelName: 'Ingredient',
    tableName: 'ingredients',
    underscored: true,
    timestamps: true,
    indexes: [{ unique: true, fields: ['name'] }, { fields: ['is_active'] }],
  },
);
