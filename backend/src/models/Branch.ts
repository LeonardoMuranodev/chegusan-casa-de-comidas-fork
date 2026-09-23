import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";
import { decimalGetter } from "../utils/decimalGetter";

export class Branch extends Model {
  declare id: string;
  declare name: string;
  declare addressText: string;
  declare phone: string;
  declare imageUrl: string;
  declare latitude: number | null;
  declare longitude: number | null;
  declare isActive: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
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
    addressText: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "address_text",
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
  },
  {
    sequelize,
    modelName: "Branch",
    tableName: "branches",
    underscored: true,
    timestamps: true,
  },
);
