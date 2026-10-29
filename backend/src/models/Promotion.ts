import {
  BelongsToManyGetAssociationsMixin,
  BelongsToManySetAssociationsMixin,
  DataTypes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';
import { Branch } from './Branch';
import { Product } from './Product';

export class Promotion extends Model {
  declare id: string;
  declare name: string;
  declare type: 'two_for_one' | 'off_15' | 'happy_hour' | 'combo';
  declare description: string | null;
  declare discountPercent: number | null;
  declare validDays: number[];
  declare startTime: string;
  declare endTime: string;
  declare imageUrl: string | null;
  declare isActive: boolean;
  /** Sucursal de la promoción. `null` = promoción global (todas las sucursales). */
  declare branchId: string | null;
  declare branch?: Branch;
  declare products?: Product[];
  declare getProducts: BelongsToManyGetAssociationsMixin<Product>;
  declare setProducts: BelongsToManySetAssociationsMixin<Product, string>;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Promotion.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    discountPercent: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    validDays: {
      type: DataTypes.ARRAY(DataTypes.INTEGER),
      allowNull: false,
    },
    startTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    endTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'image_url',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    branchId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'branch_id',
      references: { model: 'branches', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
  },
  {
    sequelize,
    modelName: 'Promotion',
    tableName: 'promotions',
    underscored: true,
    timestamps: true,
  },
);