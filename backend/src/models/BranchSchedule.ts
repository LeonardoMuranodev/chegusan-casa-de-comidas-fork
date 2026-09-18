import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class BranchSchedule extends Model {
  declare id: string;
  declare branchId: string;
  declare dayOfWeek: number;
  declare openingTime: string;
  declare closingTime: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

BranchSchedule.init(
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
    dayOfWeek: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'day_of_week',
      validate: { min: 0, max: 6 },
    },
    openingTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'opening_time',
    },
    closingTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'closing_time',
    },
  },
  {
    sequelize,
    modelName: 'BranchSchedule',
    tableName: 'branch_schedules',
    underscored: true,
    timestamps: true,
    indexes: [{ unique: true, fields: ['branch_id', 'day_of_week'] }],
  },
);
