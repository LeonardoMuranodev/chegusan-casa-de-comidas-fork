'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        const usersTable = await queryInterface.describeTable('usuarios');

        if (!usersTable.is_active) {
            await queryInterface.addColumn('usuarios', 'is_active', {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            });
        }

        if (!usersTable.address) {
            await queryInterface.addColumn('usuarios', 'address', {
                type: Sequelize.STRING(255),
                allowNull: true,
            });
        }

        await queryInterface.sequelize.query(
            `UPDATE usuarios SET is_active = true WHERE is_active IS NULL`,
        );
    },

    async down(queryInterface) {
        const usersTable = await queryInterface.describeTable('usuarios');
        if (usersTable.is_active) {
            await queryInterface.removeColumn('usuarios', 'is_active');
        }
        if (usersTable.address) {
            await queryInterface.removeColumn('usuarios', 'address');
        }
    },
};
