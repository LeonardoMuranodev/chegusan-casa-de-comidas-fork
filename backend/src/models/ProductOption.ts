import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { decimalGetter } from '../utils/decimalGetter';

export class ProductOption extends Model {
  declare id: string;
  declare productId: string;
  declare type: string;
  declare name: string;
  declare priceDelta: number;
  declare isAvailable: boolean;
  declare sortOrder: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

ProductOption.init(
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
    },
    // 'extra' | 'remove' | 'size' | 'flavor' (validado en schemas/product.schema.ts)
    type: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    // Diferencia de precio sobre el precio base del producto. Siempre 0 en
    // 'remove': quitar un ingrediente no descuenta (regla de negocio).
    priceDelta: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      get() {
        return decimalGetter.call(this, 'priceDelta');
      },
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    modelName: 'ProductOption',
    tableName: 'product_options',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['product_id'] }],
  },
);
