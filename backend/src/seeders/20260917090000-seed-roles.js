'use strict';
const crypto = require('crypto');

const SYSTEM_ROLES = ['usuario', 'administrador', 'administrador regional'];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        for (const name of SYSTEM_ROLES) {
            const exists = await queryInterface.sequelize.query(
                'SELECT id FROM roles WHERE name = :name',
                { type: queryInterface.sequelize.QueryTypes.SELECT, replacements: { name } },
            );
            if (exists.length === 0) {
                await queryInterface.bulkInsert(
                    'roles',
                    [{ id: crypto.randomUUID(), name, createdAt: new Date(), updatedAt: new Date() }],
                    {},
                );
            }
        }
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('roles', { name: SYSTEM_ROLES }, {});
    },
};