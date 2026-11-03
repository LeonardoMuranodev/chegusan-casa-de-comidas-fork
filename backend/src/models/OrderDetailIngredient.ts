import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

/**
 * Snapshot del consumo de ingredientes de una línea de pedido. Se guarda al
 * crear el pedido para poder restituir exactamente lo consumido aunque la
 * receta del producto cambie después (o el ingrediente se elimine).
 */
export class OrderDetailIngredient extends Model {
  declare id: string;
  declare orderDetailId: string;
  declare ingredientId: string | null;
  declare ingredientName: string;
  declare unit: string;
  declare quantity: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderDetailIngredient.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    orderDetailId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'order_detail_id',
      references: { model: 'order_details', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    // Sin FK dura: el ingrediente puede eliminarse sin romper el historial.
    ingredientId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'ingredient_id',
    },
    ingredientName: {
      type: DataTypes.STRING(120),
      allowNull: false,
      field: 'ingredient_name',
    },
    unit: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'unidad',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0 },
    },
  },
  {
    sequelize,
    modelName: 'OrderDetailIngredient',
    tableName: 'order_detail_ingredients',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['order_detail_id'] },
      { fields: ['ingredient_id'] },
    ],
  },
);
