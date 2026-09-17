'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Garantizar role_id en todos los usuarios (fallback rol usuario)
        await queryInterface.sequelize.query(
            `UPDATE usuarios AS u
                SET role_id = r.id
               FROM roles AS r
              WHERE u.role_id IS NULL
                AND r.name = 'usuario'`,
        );

        const usersTable = await queryInterface.describeTable('usuarios');

        // role_id pasa a ser obligatorio
        if (usersTable.role_id && usersTable.role_id.allowNull === true) {
            await queryInterface.changeColumn('usuarios', 'role_id', {
                type: Sequelize.UUID,
                allowNull: false,
            });
        }

        // Eliminar la columna rol y su tipo ENUM
        if (usersTable.rol) {
            await queryInterface.removeColumn('usuarios', 'rol');
        }
        await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_usuarios_rol";');
    },

    async down(queryInterface, Sequelize) {
        const usersTable = await queryInterface.describeTable('usuarios');

        if (!usersTable.rol) {
            await queryInterface.addColumn('usuarios', 'rol', {
                type: Sequelize.ENUM('usuario', 'administrador'),
                allowNull: false,
                defaultValue: 'usuario',
            });
            await queryInterface.sequelize.query(
                `UPDATE usuarios AS u
                    SET rol = r.name
                   FROM roles AS r
                  WHERE u.role_id = r.id
                    AND r.name IN ('usuario', 'administrador')`,
            );
        }

        if (usersTable.role_id && usersTable.role_id.allowNull === false) {
            await queryInterface.changeColumn('usuarios', 'role_id', {
                type: Sequelize.UUID,
                allowNull: true,
            });
        }
    },
};