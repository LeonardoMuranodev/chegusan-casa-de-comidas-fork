import { SystemSetting } from '../models';
import { SystemSettingsData, UpdateSettingsInput } from '../schemas/settings.schema';
import { broadcastSettingsUpdate } from '../socket';
import { logger } from '../utils/logger';

export const DEFAULT_SETTINGS: SystemSettingsData = {
  deliveryBaseCost: 1500.00,
  freeDeliveryThreshold: 25000.00,
  minOrderAmount: 5000.00,
  maxOrderAmount: 150000.00,
  maxItemsPerOrder: 25,
  maxCoverageKm: 10.00,
  basePrepTimeMinutes: 25,
  storePaused: false,
  storePausedMessage: 'En este momento no estamos tomando pedidos.',
  promotionStrategy: 'BEST_BENEFIT',
  maxOrderDiscountPercent: 50,
  birthdayDiscountEnabled: true,
  birthdayDiscountType: 'percentage',
  birthdayDiscountValue: 20.00,
  birthdayValidityDays: 3,
};

const mapModelToData = (row: SystemSetting): SystemSettingsData => ({
  deliveryBaseCost: Number(row.deliveryBaseCost ?? DEFAULT_SETTINGS.deliveryBaseCost),
  freeDeliveryThreshold: row.freeDeliveryThreshold !== null ? Number(row.freeDeliveryThreshold) : null,
  minOrderAmount: Number(row.minOrderAmount ?? DEFAULT_SETTINGS.minOrderAmount),
  maxOrderAmount: Number(row.maxOrderAmount ?? DEFAULT_SETTINGS.maxOrderAmount),
  maxItemsPerOrder: Number(row.maxItemsPerOrder ?? DEFAULT_SETTINGS.maxItemsPerOrder),
  maxCoverageKm: Number(row.maxCoverageKm ?? DEFAULT_SETTINGS.maxCoverageKm),
  basePrepTimeMinutes: Number(row.basePrepTimeMinutes ?? DEFAULT_SETTINGS.basePrepTimeMinutes),
  storePaused: Boolean(row.storePaused),
  storePausedMessage: String(row.storePausedMessage ?? DEFAULT_SETTINGS.storePausedMessage),
  promotionStrategy: (row.promotionStrategy as 'BEST_BENEFIT' | 'STACKABLE') || DEFAULT_SETTINGS.promotionStrategy,
  maxOrderDiscountPercent: Number(row.maxOrderDiscountPercent ?? DEFAULT_SETTINGS.maxOrderDiscountPercent),
  birthdayDiscountEnabled: Boolean(row.birthdayDiscountEnabled),
  birthdayDiscountType: (row.birthdayDiscountType as 'percentage' | 'fixed') || DEFAULT_SETTINGS.birthdayDiscountType,
  birthdayDiscountValue: Number(row.birthdayDiscountValue ?? DEFAULT_SETTINGS.birthdayDiscountValue),
  birthdayValidityDays: Number(row.birthdayValidityDays ?? DEFAULT_SETTINGS.birthdayValidityDays),
});

/**
 * Obtiene la configuración completa del sistema (con fallback seguro en memoria si no hay BD)
 */
export const getSettings = async (): Promise<SystemSettingsData> => {
  try {
    let row = await SystemSetting.findByPk(1);
    if (!row) {
      row = await SystemSetting.create({
        id: 1,
        ...DEFAULT_SETTINGS,
      });
    }
    return mapModelToData(row);
  } catch (err) {
    logger.error({ err }, '[SettingsService] Error al obtener settings de BD, usando fallback en memoria');
    return { ...DEFAULT_SETTINGS };
  }
};

/**
 * Obtiene solo los parámetros públicos que necesitan el catálogo y el checkout del cliente
 */
export const getPublicSettings = async () => {
  const settings = await getSettings();
  return {
    deliveryBaseCost: settings.deliveryBaseCost,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
    minOrderAmount: settings.minOrderAmount,
    maxOrderAmount: settings.maxOrderAmount,
    maxItemsPerOrder: settings.maxItemsPerOrder,
    maxCoverageKm: settings.maxCoverageKm,
    basePrepTimeMinutes: settings.basePrepTimeMinutes,
    storePaused: settings.storePaused,
    storePausedMessage: settings.storePausedMessage,
    promotionStrategy: settings.promotionStrategy,
    maxOrderDiscountPercent: settings.maxOrderDiscountPercent,
    birthdayDiscountEnabled: settings.birthdayDiscountEnabled,
    birthdayDiscountType: settings.birthdayDiscountType,
    birthdayDiscountValue: settings.birthdayDiscountValue,
    birthdayValidityDays: settings.birthdayValidityDays,
  };
};

/**
 * Actualiza la configuración del sistema (solo administradores) y notifica por WebSockets
 */
export const updateSettings = async (input: UpdateSettingsInput): Promise<SystemSettingsData> => {
  let row = await SystemSetting.findByPk(1);
  if (!row) {
    row = await SystemSetting.create({
      id: 1,
      ...DEFAULT_SETTINGS,
      ...input,
    });
  } else {
    await row.update(input);
  }

  const updated = mapModelToData(row);

  // Notificar a todos los clientes y administradores conectados
  broadcastSettingsUpdate(updated as unknown as Record<string, unknown>);

  return updated;
};
