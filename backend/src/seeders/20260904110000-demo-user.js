'use strict';
const bcrypt = require('bcrypt');
const crypto = require('crypto');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        const existing = await queryInterface.sequelize.query(
            `SELECT id FROM usuarios WHERE email = 'admin@chegusan.ar'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existing.length === 0) {
            const passwordHash = await bcrypt.hash('Admin123', 10);
            await queryInterface.bulkInsert('usuarios', [{
                id: crypto.randomUUID(),
                first_name: 'Admin',
                last_name: 'Desarrollador',
                phone: '1100000000',
                email: 'admin@chegusan.ar',
                password: passwordHash,
                rol: 'administrador',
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
