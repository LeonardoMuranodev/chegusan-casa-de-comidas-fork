import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

/**
 * Estado de pedido configurable. `name` es el string persistido en
 * `orders.current_status` y `status_histories.status` (sin FK por
 * compatibilidad con el histórico existente). Renombrar un estado cascadea
 * esas dos columnas en la misma transacción.
 *
 * `isInitial`, `isCompleted` y `triggersDeliveryEta` son roles de negocio que
 * reemplazan los nombres hardcodeados. `isArchived` implementa el borrado
 * lógico: el estado deja de ofrecerse pero sigue resolviendo pedidos e
 * historiales existentes.
 */
export class OrderStatus extends Model {
  declare id: string;
  declare name: string;
  declare color: string | null;
  declare sortOrder: number;
  declare isTerminal: boolean;
  declare isCancellation: boolean;
  declare countsAsSale: boolean;
  declare clientCancellable: boolean;
  declare isSystem: boolean;
  declare isActive: boolean;
  declare isInitial: boolean;
  declare isCompleted: boolean;
  declare triggersDeliveryEta: boolean;
  declare isArchived: boolean;
  declare archivedAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderStatus.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    color: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'sort_order',
    },
    isTerminal: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_terminal',
    },
    isCancellation: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_cancellation',
    },
    countsAsSale: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'counts_as_sale',
    },
    clientCancellable: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'client_cancellable',
    },
    isSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_system',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
    isInitial: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_initial',
    },
    isCompleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_completed',
    },
    triggersDeliveryEta: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'triggers_delivery_eta',
    },
    isArchived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_archived',
    },
    archivedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'archived_at',
    },
  },
  {
    sequelize,
    modelName: 'OrderStatus',
    tableName: 'order_statuses',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['sort_order'] }],
  },
);
