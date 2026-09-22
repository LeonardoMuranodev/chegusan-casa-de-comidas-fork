import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export class Claim extends Model {
  declare id: string;
  declare userId: string | null;
  declare guestName: string | null;
  declare guestEmail: string | null;
  declare guestPhone: string | null;
  declare type: string;
  declare orderNumber: string | null;
  declare subject: string;
  declare description: string;
  declare status: string;
  declare adminNotes: string | null;
  declare readonly user?: User;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Claim.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'user_id',
    },
    guestName: {
      type: DataTypes.STRING(150),
      allowNull: true,
      field: 'guest_name',
    },
    guestEmail: {
      type: DataTypes.STRING(150),
      allowNull: true,
      field: 'guest_email',
    },
    guestPhone: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'guest_phone',
    },
    type: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'OTRO',
    },
    orderNumber: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'order_number',
    },
    subject: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'PENDIENTE',
    },
    adminNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: 'admin_notes',
    },
  },
  {
    sequelize,
    modelName: 'Claim',
    tableName: 'claims',
    underscored: true,
    timestamps: true,
  }
);
