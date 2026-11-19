import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";
import { decimalGetter } from "../utils/decimalGetter";
import type { BranchSchedule } from "./BranchSchedule";
import type { User } from "./User";

export class Branch extends Model {
  declare id: string;
  declare name: string;
  declare street: string;
  declare number: string;
  declare city: string;
  declare postalCode: string;
  declare phone: string;
  declare imageUrl: string;
  declare latitude: number | null;
  declare longitude: number | null;
  declare isActive: boolean;
  declare regionalAdminId: string | null;
  /** Asociación `belongsTo` cargada con `include: [{ as: 'regionalAdmin' }]`. */
  declare regionalAdmin?: User;
  /** Asociación `hasMany` cargada con `include: [{ as: 'schedules' }]`. */
  declare schedules?: BranchSchedule[];
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
  declare deletedAt: Date | null;
}

Branch.init(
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
      unique: true,
    },
    street: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    number: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    postalCode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'postal_code',
      defaultValue: '0000',
    },
    phone: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
      get() {
        return decimalGetter.call(this, "latitude");
      },
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
      get() {
        return decimalGetter.call(this, "longitude");
      },
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: false,
      field: "image_url",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active",
    },
    regionalAdminId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "regional_admin_id",
      references: { model: "usuarios", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "deleted_at",
    },
  },
  {
    sequelize,
    modelName: "Branch",
    tableName: "branches",
    underscored: true,
    timestamps: true,
    paranoid: true,
  },
);
