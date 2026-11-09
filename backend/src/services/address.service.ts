import { Address } from '../models/Address';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';
import { geocodeAddress } from '../utils/geocode';
import { logger } from '../utils/logger';

export const listUserAddresses = async (userId: string) => {
  return await Address.findAll({
    where: { userId },
    order: [
      ['isMain', 'DESC'],
      ['createdAt', 'ASC'],
    ],
  });
};

/**
 * Resuelve las coordenadas de una dirección: usa las que venga el cliente y,
 * si no hay, geocodifica el texto (best effort: si falla, la dirección se
 * guarda igual sin coordenadas).
 */
const resolveCoordinates = async (
  latitude: number | null | undefined,
  longitude: number | null | undefined,
  street: string | undefined,
  number: string | undefined,
  city: string | undefined,
): Promise<{ latitude: number | null; longitude: number | null }> => {
  if (latitude != null && longitude != null) {
    return { latitude: Number(latitude), longitude: Number(longitude) };
  }
  if (street && number && city) {
    try {
      const coords = await geocodeAddress(`${street} ${number}, ${city}`);
      return coords;
    } catch (error) {
      logger.warn({ error }, 'No se pudo geocodificar la dirección');
    }
  }
  return { latitude: latitude ?? null, longitude: longitude ?? null };
};

export interface AddressInput {
  street: string;
  number: string;
  city: string;
  postalCode: string;
  apartment?: string | null;
  instructions?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export const createAddress = async (userId: string, input: AddressInput) => {
  const existingCount = await Address.count({ where: { userId } });

  const isDuplicate = await Address.findOne({
    where: {
      userId,
      street: input.street,
      number: input.number,
      city: input.city,
      postalCode: input.postalCode,
      apartment: input.apartment || null,
      instructions: input.instructions || null,
    }
  });

  if (isDuplicate) {
    throw new ApiError('DUPLICATE_ADDRESS', 'Esta dirección ya existe en tu libreta con los mismos datos.', 400);
  }

  const coords = await resolveCoordinates(
    input.latitude,
    input.longitude,
    input.street,
    input.number,
    input.city,
  );

  const address = await Address.create({
    userId,
    street: input.street,
    number: input.number,
    city: input.city,
    postalCode: input.postalCode,
    apartment: input.apartment || null,
    instructions: input.instructions || null,
    latitude: coords.latitude,
    longitude: coords.longitude,
    isMain: existingCount === 0, // First address is always main
  });

  return address;
};

export const updateAddress = async (
  userId: string,
  addressId: string,
  input: Partial<AddressInput>,
) => {
  const address = await findOrThrow(Address, addressId, 'NOT_FOUND', 'Dirección no encontrada');
  if (address.userId !== userId) throw new ApiError('FORBIDDEN', 'No puedes editar esta dirección', 403);

  // Solo se tocan las coordenadas si vienen en el payload: si no, se conserva
  // la posición ya guardada.
  const hasCoords = input.latitude != null && input.longitude != null;
  const coords = hasCoords
    ? { latitude: Number(input.latitude), longitude: Number(input.longitude) }
    : { latitude: address.latitude, longitude: address.longitude };

  await address.update({ ...input, ...coords });
  return address;
};

export const removeAddress = async (userId: string, addressId: string) => {
  const address = await findOrThrow(Address, addressId, 'NOT_FOUND', 'Dirección no encontrada');
  if (address.userId !== userId) throw new ApiError('FORBIDDEN', 'No puedes eliminar esta dirección', 403);

  const count = await Address.count({ where: { userId } });
  if (count <= 1) {
    throw new ApiError('CANNOT_DELETE_LAST_ADDRESS', 'No puedes eliminar tu única dirección.', 400);
  }

  const wasMain = address.isMain;
  await address.destroy();

  // If deleted address was main, assign new main to the oldest remaining
  if (wasMain) {
    const oldest = await Address.findOne({
      where: { userId },
      order: [['createdAt', 'ASC']],
    });
    if (oldest) {
      await oldest.update({ isMain: true });
    }
  }
};

export const setMainAddress = async (userId: string, addressId: string) => {
  const address = await findOrThrow(Address, addressId, 'NOT_FOUND', 'Dirección no encontrada');
  if (address.userId !== userId) throw new ApiError('FORBIDDEN', 'No puedes editar esta dirección', 403);

  if (address.isMain) return address;

  // Transaction to unset previous main and set new main
  const sequelize = Address.sequelize!;
  await sequelize.transaction(async (t) => {
    await Address.update({ isMain: false }, { where: { userId, isMain: true }, transaction: t });
    await address.update({ isMain: true }, { transaction: t });
  });

  return address;
};
