'use strict';
const bcrypt = require('bcryptjs');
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
            const branch = await queryInterface.sequelize.query(
                'SELECT id FROM branches LIMIT 1',
                { type: queryInterface.sequelize.QueryTypes.SELECT }
            );
            const userId = crypto.randomUUID();
            await queryInterface.bulkInsert('usuarios', [{
                id: userId,
                first_name: 'Admin',
                last_name: 'Desarrollador',
                phone: process.env.ADMIN_PHONE || '1100000000',
                email: adminEmail,
                password: passwordHash,
                role_id: adminRole[0] ? adminRole[0].id : null,
                branch_id: branch[0] ? branch[0].id : null,
                createdAt: new Date(),
                updatedAt: new Date()
            }], {});

            await queryInterface.bulkInsert('addresses', [{
                id: crypto.randomUUID(),
                user_id: userId,
                street: 'Calle Falsa',
                number: '123',
                apartment: 'A',
                city: 'Caseros',
                postal_code: '1678',
                instructions: 'Dejar en recepción',
                is_main: true,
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
