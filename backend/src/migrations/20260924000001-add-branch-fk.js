'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Eliminar pedidos anteriores para evitar conflicto con NOT NULL
    // Orden correcto por FKs: status_histories -> order_details -> orders
    await queryInterface.sequelize.query('DELETE FROM "status_histories";');
    await queryInterface.sequelize.query('DELETE FROM "order_details";');
    await queryInterface.sequelize.query('DELETE FROM "orders";');

    // 2. Asegurar que exista al menos una sucursal para asignar a usuarios existentes con branch_id NULL
    // (branches ya existe por migración 20260924000000)
    const [branches] = await queryInterface.sequelize.query('SELECT id FROM "branches" LIMIT 1;');
    let defaultBranchId;
    if (branches.length === 0) {
      const [result] = await queryInterface.sequelize.query(`
        INSERT INTO "branches" (id, name, address_text, phone, is_active, created_at, updated_at)
        VALUES (gen_random_uuid(), 'Casa Central', 'Av. Corrientes 1234, CABA', '1140000000', true, NOW(), NOW())
        RETURNING id;
      `);
      defaultBranchId = result[0].id;
    } else {
      defaultBranchId = branches[0].id;
    }

    // 3. Asignar sucursal por defecto a usuarios sin branch_id (para poder hacer NOT NULL)
    await queryInterface.sequelize.query(
      `UPDATE "usuarios" SET branch_id = '${defaultBranchId}' WHERE branch_id IS NULL;`,
    );

    // 4. Cambiar columnas a NOT NULL
    await queryInterface.changeColumn('usuarios', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: false,
    });

    await queryInterface.changeColumn('orders', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: false,
    });

    // 5. Añadir FKs RESTRICT (no borrar sucursal con usuarios/pedidos)
    await queryInterface.addConstraint('usuarios', {
      fields: ['branch_id'],
      type: 'foreign key',
      name: 'usuarios_branch_id_fkey',
      references: { table: 'branches', field: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.addConstraint('orders', {
      fields: ['branch_id'],
      type: 'foreign key',
      name: 'orders_branch_id_fkey',
      references: { table: 'branches', field: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });
  },

  async down(queryInterface, Sequelize) {
    try {
      await queryInterface.removeConstraint('orders', 'orders_branch_id_fkey');
    } catch {}
    try {
      await queryInterface.removeConstraint('usuarios', 'usuarios_branch_id_fkey');
    } catch {}

    await queryInterface.changeColumn('orders', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: true,
    });

    await queryInterface.changeColumn('usuarios', 'branch_id', {
      type: Sequelize.UUID,
      allowNull: true,
    });
  },
};
