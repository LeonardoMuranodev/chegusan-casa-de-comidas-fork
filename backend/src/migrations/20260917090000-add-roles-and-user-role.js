'use strict';
const crypto = require('crypto');

const SYSTEM_ROLES = ['usuario', 'administrador', 'delivery'];

async function tableExists(queryInterface, tableName) {
    const rows = await queryInterface.sequelize.query(
        `SELECT to_regclass('public.${tableName}') AS table_name`,
        { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    return Boolean(rows[0] && rows[0].table_name);
}

async function roleExists(queryInterface, name) {
    const rows = await queryInterface.sequelize.query(
        'SELECT id FROM roles WHERE name = :name',
        { type: queryInterface.sequelize.QueryTypes.SELECT, replacements: { name } },
    );
    return rows.length > 0;
}

module.exports = {
    async up(queryInterface, Sequelize) {
        // 1. Crear tabla roles (idempotente)
        if (!(await tableExists(queryInterface, 'roles'))) {
            await queryInterface.createTable('roles', {
                id: {
                    type: Sequelize.UUID,
                    defaultValue: Sequelize.UUIDV4,
                    allowNull: false,
                    primaryKey: true,
                },
                name: {
                    type: Sequelize.STRING(50),
                    allowNull: false,
                    unique: true,
                },
                createdAt: {
                    type: Sequelize.DATE,
                    allowNull: false,
                    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
                },
                updatedAt: {
                    type: Sequelize.DATE,
                    allowNull: false,
                    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
                },
            });
        }

        // 2. Insertar roles base (idempotente)
        for (const name of SYSTEM_ROLES) {
            if (!(await roleExists(queryInterface, name))) {
                await queryInterface.bulkInsert(
                    'roles',
                    [{ id: crypto.randomUUID(), name, createdAt: new Date(), updatedAt: new Date() }],
                    {},
                );
            }
        }

        const usersTable = await queryInterface.describeTable('usuarios');

        // 3. Agregar columnas role_id y branch_id (idempotente)
        if (!usersTable.role_id) {
            await queryInterface.addColumn('usuarios', 'role_id', {
                type: Sequelize.UUID,
                allowNull: true,
            });
        }
        if (!usersTable.branch_id) {
            await queryInterface.addColumn('usuarios', 'branch_id', {
                type: Sequelize.UUID,
                allowNull: true,
            });
        }

        // 4. Backfill de role_id desde la columna rol
        await queryInterface.sequelize.query(
            `UPDATE usuarios AS u
                SET role_id = r.id
               FROM roles AS r
              WHERE u.role_id IS NULL
                AND u.rol::text = r.name`,
        );
        // Fallback: usuarios sin rol concordable -> rol 'usuario'
        await queryInterface.sequelize.query(
            `UPDATE usuarios AS u
                SET role_id = r.id
               FROM roles AS r
              WHERE u.role_id IS NULL
                AND r.name = 'usuario'`,
        );

        // 5. FK role_id -> roles.id (idempotente)
        const fks = await queryInterface.getForeignKeyReferencesForTable('usuarios');
        if (!fks.some((fk) => fk.constraintName === 'usuarios_role_id_fkey')) {
            await queryInterface.addConstraint('usuarios', {
                fields: ['role_id'],
                type: 'foreign key',
                name: 'usuarios_role_id_fkey',
                references: { table: 'roles', field: 'id' },
                onDelete: 'RESTRICT',
                onUpdate: 'CASCADE',
            });
        }
    },

    async down(queryInterface) {
        const usersTable = await queryInterface.describeTable('usuarios');
        if (usersTable.role_id) {
            const fks = await queryInterface.getForeignKeyReferencesForTable('usuarios');
            if (fks.some((fk) => fk.constraintName === 'usuarios_role_id_fkey')) {
                await queryInterface.removeConstraint('usuarios', 'usuarios_role_id_fkey');
            }
            await queryInterface.removeColumn('usuarios', 'role_id');
        }
        if (usersTable.branch_id) {
            await queryInterface.removeColumn('usuarios', 'branch_id');
        }
        if (await tableExists(queryInterface, 'roles')) {
            await queryInterface.dropTable('roles');
        }
    },
};