'use strict';
const crypto = require('crypto');

/**
 * Catálogo inicial de estados de pedido y sus transiciones, replicando
 * exactamente los valores que hasta ahora estaban hardcodeados en
 * `src/schemas/order.schema.ts` (ORDER_STATUSES / ORDER_STATUS_TRANSITIONS).
 * Idempotente: sólo inserta lo que no existe.
 *
 * @type {import('sequelize-cli').Migration}
 */
const STATUS_SEED = [
  { name: 'Pendiente', color: '#6B7280', sortOrder: 0, clientCancellable: true, isInitial: true },
  { name: 'Confirmado', color: '#3B82F6', sortOrder: 1, clientCancellable: true },
  { name: 'En preparacion', display: 'En preparaci\u00f3n', color: '#FCD34D', sortOrder: 2 },
  { name: 'Listo para entregar', color: '#8B5CF6', sortOrder: 3 },
  { name: 'Despachado', color: '#0D9488', sortOrder: 4 },
  { name: 'En camino', color: '#6366F1', sortOrder: 5, triggersDeliveryEta: true },
  { name: 'Entregado', color: '#10B981', sortOrder: 6, isTerminal: true, isCompleted: true },
  { name: 'Cancelado', color: '#F43F5E', sortOrder: 7, isTerminal: true, isCancellation: true, countsAsSale: false },
];

// El nombre persistido debe coincidir carácter a carácter con lo que ya
// guardan orders.current_status y status_histories.status.
const PERSISTED_NAME = (s) => s.display ?? s.name;

const TRANSITIONS = [
  ['Pendiente', 'Confirmado'],
  ['Pendiente', 'Cancelado'],
  ['Confirmado', 'En preparacion'],
  ['Confirmado', 'Cancelado'],
  ['En preparacion', 'Listo para entregar'],
  ['En preparacion', 'Cancelado'],
  ['Listo para entregar', 'Despachado'],
  ['Listo para entregar', 'Cancelado'],
  ['Despachado', 'En camino'],
  ['Despachado', 'Cancelado'],
  ['En camino', 'Entregado'],
];

module.exports = {
  async up(queryInterface) {
    const ids = {};
    for (const s of STATUS_SEED) {
      const name = PERSISTED_NAME(s);
      const existing = await queryInterface.sequelize.query(
        'SELECT id FROM order_statuses WHERE name = :name',
        { type: queryInterface.sequelize.QueryTypes.SELECT, replacements: { name } },
      );
      if (existing.length === 0) {
        const id = crypto.randomUUID();
        await queryInterface.bulkInsert('order_statuses', [
          {
            id,
            name,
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
        ids[name] = id;
      } else {
        ids[name] = existing[0].id;
      }
    }

    for (const [from, to] of TRANSITIONS) {
      const fromId = ids[PERSISTED_NAME(STATUS_SEED.find((s) => s.name === from))];
      const toId = ids[PERSISTED_NAME(STATUS_SEED.find((s) => s.name === to))];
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
    const names = STATUS_SEED.map(PERSISTED_NAME);
    await queryInterface.bulkDelete('order_statuses', { name: names }, {});
  },
};
