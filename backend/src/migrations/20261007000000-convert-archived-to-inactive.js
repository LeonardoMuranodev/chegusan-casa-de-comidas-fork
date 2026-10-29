'use strict';

/**
 * Migracion de datos (sin cambios de esquema).
 *
 * El estado "archivado" (deleted_at no nulo) deja de existir como concepto y
 * se reemplaza por "desactivado" (is_active/is_available en false). Esta
 * migracion convierte las filas archivadas en desactivadas y limpia
 * deleted_at para que sigan siendo visibles y reactivables desde el panel.
 *
 * Sin este paso, las filas con deleted_at no nulo quedarian ocultas por el
 * modo paranoid de Sequelize y no habria forma de listarlas ni reactivarlas.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    const archived = { deleted_at: { [Op.ne]: null } };

    // Al desactivar una categoria, sus productos quedan no disponibles (misma
    // regla que aplica setCategoryActive). Se resuelve antes de limpiar el
    // deleted_at de las categorias para no perder el vinculo con las archivadas.
    await queryInterface.sequelize.query(
      `UPDATE products SET is_available = false
       WHERE category_id IN (SELECT id FROM categories WHERE deleted_at IS NOT NULL)`,
    );

    await queryInterface.bulkUpdate(
      'products',
      { is_available: false, deleted_at: null },
      archived,
    );
    await queryInterface.bulkUpdate(
      'categories',
      { is_active: false, deleted_at: null },
      archived,
    );
    await queryInterface.bulkUpdate(
      'branches',
      { is_active: false, deleted_at: null },
      archived,
    );
    await queryInterface.bulkUpdate(
      'usuarios',
      { is_active: false, deleted_at: null },
      archived,
    );
  },

  async down() {
    // Migracion de datos sin reversion: el origen (archivado) dejo de existir
    // como concepto, por lo que no se vuelven a archivar registros.
  },
};
