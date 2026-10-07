import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class OrderDetailCustomization extends Model {
  declare id: string;
  declare orderDetailId: string;
  declare optionId: string | null;
  declare type: string;
  declare name: string;
  declare priceDelta: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderDetailCustomization.init(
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
    },
    // Referencia a product_options SIN FK: el admin puede borrar opciones
    // sin afectar el historial. Se conserva para re-linkar en "repetir pedido".
    optionId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    // Copia al momento de la compra (junto a name/priceDelta): un cambio
    // posterior del producto no altera los pedidos anteriores.
    type: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    priceDelta: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      get() {
        return decimalGetter.call(this, 'priceDelta');
      },
    },
  },
  {
    sequelize,
    modelName: 'OrderDetailCustomization',
    tableName: 'order_detail_customizations',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['order_detail_id'] }],
  },
);
