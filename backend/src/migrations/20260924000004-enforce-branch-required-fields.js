'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Backfill por si quedó algún registro previo con null (no debería, pero por seguridad)
    await queryInterface.sequelize.query(`
      UPDATE branches
      SET phone = COALESCE(phone, '1140000000'),
          image_url = COALESCE(image_url, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80')
      WHERE phone IS NULL OR image_url IS NULL;
    `);

    // Asegurar que cada branch tenga al menos 1 schedule (lunes por defecto si no tiene)
    const [orphans] = await queryInterface.sequelize.query(`
      SELECT b.id FROM branches b
      LEFT JOIN branch_schedules s ON s.branch_id = b.id
      GROUP BY b.id HAVING COUNT(s.id) = 0;
    `);
    for (const row of orphans) {
      await queryInterface.bulkInsert('branch_schedules', [
        {
          id: require('crypto').randomUUID(),
          branch_id: row.id,
          day_of_week: 1,
          opening_time: '10:00',
          closing_time: '23:00',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ]);
    }

    await queryInterface.changeColumn('branches', 'phone', {
      type: Sequelize.STRING(30),
      allowNull: false,
    });
    await queryInterface.changeColumn('branches', 'image_url', {
      type: Sequelize.STRING(500),
      allowNull: false,
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('branches', 'phone', {
      type: Sequelize.STRING(30),
      allowNull: true,
    });
    await queryInterface.changeColumn('branches', 'image_url', {
      type: Sequelize.STRING(500),
      allowNull: true,
    });
  },
};
