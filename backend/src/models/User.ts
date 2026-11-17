import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { Role } from './Role';
import type { Branch } from './Branch';

export class User extends Model {
    declare id: string;
    declare first_name: string;
    declare last_name: string;
    declare phone: string;
    declare email: string;
    declare password: string;
    declare roleId: string;
    declare branchId: string;
    declare isActive: boolean;
    declare birth_date: Date | string | null;
    declare bio: string | null;
    declare avatar_url: string | null;
    declare reset_token: string | null;
    declare reset_token_expiry: Date | string | null;
    declare readonly role?: Role;
    declare readonly managedBranches?: Branch[];
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
    declare deletedAt: Date | null;
}

User.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        first_name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        last_name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true,
            },
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        roleId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'role_id',
        },
        branchId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'branch_id',
            references: { model: 'branches', key: 'id' },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_active',
        },
        birth_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },
        bio: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        avatar_url: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        reset_token: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        reset_token_expiry: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'deleted_at',
        },
    },
    {
        sequelize,
        modelName: 'User',
        tableName: 'usuarios',
        timestamps: true,
        paranoid: true,
    }
);
