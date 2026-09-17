import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { Role } from './Role';

export class User extends Model {
    declare id: string;
    declare first_name: string;
    declare last_name: string;
    declare phone: string;
    declare email: string;
    declare password: string;
    declare rol: 'usuario' | 'administrador';
    declare roleId: string | null;
    declare branchId: string | null;
    declare readonly role?: Role;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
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
        rol: {
            type: DataTypes.ENUM('usuario', 'administrador'),
            allowNull: false,
            defaultValue: 'usuario',
        },
        roleId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'role_id',
        },
        branchId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'branch_id',
        },
    },
    {
        sequelize,
        modelName: 'User',
        tableName: 'usuarios',
        timestamps: true,
    }
);
