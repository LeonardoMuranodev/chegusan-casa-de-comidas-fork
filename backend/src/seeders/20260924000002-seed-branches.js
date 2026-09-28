'use strict';
const crypto = require('crypto');

const BRANCHES = [
  {
    id: 'a0000000-0000-4000-8000-000000000101',
    name: 'Casa Central',
    street: 'Av. Corrientes',
    number: '1234',
    city: 'CABA',
    phone: '1140000001',
    image_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80',
    latitude: -34.6037,
    longitude: -58.3816,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000102',
    name: 'Palermo',
    street: 'Av. Santa Fe',
    number: '3253',
    city: 'Palermo, CABA',
    phone: '1140000002',
    image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=700&q=80',
    latitude: -34.5888,
    longitude: -58.4109,
    is_active: true,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000103',
    name: 'Caballito',
    street: 'Av. Rivadavia',
    number: '5100',
    city: 'Caballito, CABA',
    phone: '1140000003',
    image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=700&q=80',
    latitude: -34.6171,
    longitude: -58.4418,
    is_active: true,
  },
];

const SCHEDULES = [
  { day_of_week: 0, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 1, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 2, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 3, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 4, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 5, opening_time: '10:00', closing_time: '00:00' },
  { day_of_week: 6, opening_time: '10:00', closing_time: '00:00' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    for (const branch of BRANCHES) {
      // Idempotente por name (prioridad) y por id
      const existing = await queryInterface.sequelize.query(
        'SELECT id, name FROM branches WHERE name = :name OR id = :id',
        {
          type: queryInterface.sequelize.QueryTypes.SELECT,
          replacements: { name: branch.name, id: branch.id },
        },
      );

      let branchId;
      if (existing.length > 0) {
        branchId = existing[0].id;
        // Backfill si existía Casa Central creada por migración con gen_random_uuid
        await queryInterface.sequelize.query(
          `UPDATE branches SET street = :street, number = :number, city = :city, phone = :phone, image_url = :image_url, latitude = :latitude, longitude = :longitude, is_active = :is_active, updated_at = NOW() WHERE id = :id`,
          {
            replacements: {
              id: branchId,
              street: branch.street,
            number: branch.number,
            city: branch.city,
              phone: branch.phone,
              image_url: branch.image_url,
              latitude: branch.latitude,
              longitude: branch.longitude,
              is_active: branch.is_active,
            },
          },
        );
      } else {
        await queryInterface.bulkInsert(
          'branches',
          [{ ...branch, created_at: now, updated_at: now }],
          {},
        );
        branchId = branch.id;
      }

      // Schedules lun-dom (0=Domingo ... 6=Sábado)
      for (const s of SCHEDULES) {
        const exists = await queryInterface.sequelize.query(
          'SELECT id FROM branch_schedules WHERE branch_id = :branch_id AND day_of_week = :day',
          {
            type: queryInterface.sequelize.QueryTypes.SELECT,
            replacements: { branch_id: branchId, day: s.day_of_week },
          },
        );
        if (exists.length > 0) continue;

        await queryInterface.bulkInsert(
          'branch_schedules',
          [
            {
              id: crypto.randomUUID(),
              branch_id: branchId,
              day_of_week: s.day_of_week,
              opening_time: s.opening_time,
              closing_time: s.closing_time,
              created_at: now,
              updated_at: now,
            },
          ],
          {},
        );
      }
    }
  },

  async down(queryInterface) {
    const branchIds = BRANCHES.map((b) => b.id);
    // También borrar schedules de Casa Central creada con id aleatorio (por name)
    const central = await queryInterface.sequelize.query(
      `SELECT id FROM branches WHERE name = 'Casa Central'`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    const allIds = [...branchIds, ...central.map((r) => r.id)];
    await queryInterface.bulkDelete('branch_schedules', { branch_id: allIds }, {});
    await queryInterface.bulkDelete('branches', { id: branchIds }, {});
    // No borra Casa Central aleatoria por seguridad en down parcial, pero sí sus schedules
  },
};
