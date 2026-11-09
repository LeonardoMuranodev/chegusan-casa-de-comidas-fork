'use strict';
const crypto = require('crypto');
const catalog = require('../constants/orderStatuses.catalog.json');

/**
 * Catálogo inicial de estados de pedido y sus transiciones.
 *
 * La definición vive en `constants/orderStatuses.catalog.json`, compartida con
 * `schemas/order.schema.ts` (fallback del runtime): una sola fuente para no
 * duplicar nombres, flags ni transiciones. Idempotente: sólo inserta lo que
 * no existe.
 *
 * @type {import('sequelize-cli').Migration}
 */
const STATUS_SEED = catalog.statuses;
const TRANSITIONS = catalog.transitions;

module.exports = {
  async up(queryInterface) {
    const ids = {};
    for (const s of STATUS_SEED) {
      const existing = await queryInterface.sequelize.query(
        'SELECT id FROM order_statuses WHERE name = :name',
        { type: queryInterface.sequelize.QueryTypes.SELECT, replacements: { name: s.name } },
      );
      if (existing.length === 0) {
        const id = crypto.randomUUID();
        await queryInterface.bulkInsert('order_statuses', [
          {
            id,
            name: s.name,
            color: s.color ?? null,
            sort_order: s.sortOrder,
            is_terminal: Boolean(s.isTerminal),
            is_cancellation: Boolean(s.isCancellation),
            counts_as_sale: s.countsAsSale !== false,
            client_cancellable: Boolean(s.clientCancellable),
            is_system: true,
            is_active: true,
            is_initial: Boolean(s.isInitial),
            is_completed: Boolean(s.isCompleted),
            triggers_delivery_eta: Boolean(s.triggersDeliveryEta),
            is_archived: false,
            archived_at: null,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ]);
        ids[s.name] = id;
      } else {
        ids[s.name] = existing[0].id;
      }
    }

    for (const [from, to] of TRANSITIONS) {
      const fromId = ids[from];
      const toId = ids[to];
      if (!fromId || !toId) continue;
      const exists = await queryInterface.sequelize.query(
        'SELECT id FROM order_status_transitions WHERE from_status_id = :fromId AND to_status_id = :toId',
        { type: queryInterface.sequelize.QueryTypes.SELECT, replacements: { fromId, toId } },
      );
      if (exists.length === 0) {
        await queryInterface.bulkInsert('order_status_transitions', [
          {
            id: crypto.randomUUID(),
            from_status_id: fromId,
            to_status_id: toId,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ]);
      }
    }
  },

  async down(queryInterface) {
    const names = STATUS_SEED.map((s) => s.name);
    await queryInterface.bulkDelete('order_statuses', { name: names }, {});
  },
};
