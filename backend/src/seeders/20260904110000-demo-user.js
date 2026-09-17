'use strict';
const bcrypt = require('bcrypt');
const crypto = require('crypto');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@chegusan.ar';
        const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123';

        const existing = await queryInterface.sequelize.query(
            `SELECT id FROM usuarios WHERE email = :email`,
            {
                type: queryInterface.sequelize.QueryTypes.SELECT,
                replacements: { email: adminEmail }
            }
        );

        if (existing.length === 0) {
            const passwordHash = await bcrypt.hash(adminPassword, 10);
            const adminRole = await queryInterface.sequelize.query(
                'SELECT id FROM roles WHERE name = :name',
                { type: queryInterface.sequelize.QueryTypes.SELECT, replacements: { name: 'administrador' } },
            );
            await queryInterface.bulkInsert('usuarios', [{
                id: crypto.randomUUID(),
                first_name: 'Admin',
                last_name: 'Desarrollador',
                phone: process.env.ADMIN_PHONE || '1100000000',
                email: adminEmail,
                password: passwordHash,
                rol: 'administrador',
                role_id: adminRole[0] ? adminRole[0].id : null,
                createdAt: new Date(),
                updatedAt: new Date()
            }], {});
        } else {
            console.log("Se omitió la creación del Admin por defecto porque el correo ya se encuentra en uso.");
        }
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('usuarios', { email: 'admin@chegusan.ar' }, {});
    }
};
