'use strict';

/**
 * Roles de negocio y borrado lógico para los estados de pedido.
 *
 * Antes el código comparaba nombres ('Pendiente', 'En camino', 'Entregado',
 * 'Cancelado') para saber qué hacer. Eso hacía que renombrar un estado del
 * sistema rompiera la creación de pedidos, el ETA y los reportes. Estos flags
 * reemplazan esos hardcodes y permiten renombrar cualquier estado.
 *
 * `is_archived` es el borrado lógico: el estado sigue existiendo para resolver
 * pedidos e historiales viejos, pero deja de ofrecerse en el flujo y en el
 * catálogo administrable.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('order_statuses');

    const addIfMissing = async (name, definition) => {
      if (!table[name]) {
        await queryInterface.addColumn('order_statuses', name, definition);
      }
    };

    await addIfMissing('is_initial', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await addIfMissing('is_completed', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await addIfMissing('triggers_delivery_eta', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await addIfMissing('is_archived', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await addIfMissing('archived_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    // Backfill: las bases existentes ya tienen el catálogo histórico. Se
    // asignan los roles equivalentes a los nombres que estaban hardcodeados.
    const rows = await queryInterface.sequelize.query(
      `SELECT id, name, sort_order, is_terminal, is_cancellation, counts_as_sale
         FROM order_statuses
        ORDER BY sort_order ASC, name ASC`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    if (rows.length === 0) return;

    const nonCancellation = rows.filter((row) => !row.is_cancellation);
    const initial =
      nonCancellation.find((row) => row.name === 'Pendiente') ?? nonCancellation[0];
    if (initial) {
      await queryInterface.sequelize.query(
        'UPDATE order_statuses SET is_initial = true WHERE id = :id',
        { replacements: { id: initial.id } },
      );
    }

    // Se marcan todos los terminales no-cancelación que cuentan como venta.
    // Si la base no tiene ninguno, se usa el último estado del flujo como
    // completado para no dejar los reportes sin un destino.
    const completed = rows.filter(
      (row) => row.is_terminal && !row.is_cancellation && row.counts_as_sale,
    );
    const completedTargets = completed.length
      ? completed
      : nonCancellation.length
        ? [nonCancellation[nonCancellation.length - 1]]
        : [];
    for (const target of completedTargets) {
      await queryInterface.sequelize.query(
        'UPDATE order_statuses SET is_completed = true WHERE id = :id',
        { replacements: { id: target.id } },
      );
    }

    let eta =
      nonCancellation.find((row) => row.name === 'En camino') ?? null;
    if (!eta && completedTargets.length > 0) {
      const completedIds = completedTargets.map((row) => row.id);
      const incoming = await queryInterface.sequelize.query(
        'SELECT from_status_id FROM order_status_transitions WHERE to_status_id IN (:ids)',
        {
          replacements: { ids: completedIds },
          type: queryInterface.sequelize.QueryTypes.SELECT,
        },
      );
      const completedSet = new Set(completedIds);
      const fromIds = new Set(incoming.map((row) => row.from_status_id));
      eta =
        nonCancellation
          .filter(
            (row) => !completedSet.has(row.id) && fromIds.has(row.id),
          )
          .sort((a, b) => a.sort_order - b.sort_order)[0] ?? null;
    }
    if (eta) {
      await queryInterface.sequelize.query(
        'UPDATE order_statuses SET triggers_delivery_eta = true WHERE id = :id',
        { replacements: { id: eta.id } },
      );
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('order_statuses', 'is_initial');
    await queryInterface.removeColumn('order_statuses', 'is_completed');
    await queryInterface.removeColumn('order_statuses', 'triggers_delivery_eta');
    await queryInterface.removeColumn('order_statuses', 'is_archived');
    await queryInterface.removeColumn('order_statuses', 'archived_at');
  },
};
