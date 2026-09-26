import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface AddressAttributes {
  id: string;
  userId: string;
  street: string;
  number: string;
  city: string;
  postalCode: string;
  apartment?: string | null;
  instructions?: string | null;
  isMain: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface AddressCreationAttributes extends Optional<AddressAttributes, 'id' | 'createdAt' | 'updatedAt' | 'isMain'> {}

export class Address extends Model<AddressAttributes, AddressCreationAttributes> implements AddressAttributes {
  declare public id: string;
  declare public userId: string;
  declare public street: string;
  declare public number: string;
  declare public city: string;
  declare public postalCode: string;
  declare public apartment: string | null;
  declare public instructions: string | null;
  declare public isMain: boolean;
  
  declare public readonly createdAt: Date;
  declare public readonly updatedAt: Date;
}

Address.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id',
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
    },
    apartment: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    instructions: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    isMain: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      field: 'is_main',
    },
    createdAt: {
      type: DataTypes.DATE,
      field: 'createdAt'
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: 'updatedAt'
    }
  },
  {
    sequelize,
    tableName: 'addresses',
    timestamps: true,
    underscored: false,
  }
);
