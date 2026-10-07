import { Address } from '../models/Address';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';

export const listUserAddresses = async (userId: string) => {
  return await Address.findAll({
    where: { userId },
    order: [
      ['isMain', 'DESC'],
      ['createdAt', 'ASC'],
    ],
  });
};

export const createAddress = async (userId: string, input: any) => {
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

  const address = await Address.create({
    userId,
    street: input.street,
    number: input.number,
    city: input.city,
    postalCode: input.postalCode,
    apartment: input.apartment || null,
    instructions: input.instructions || null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    isMain: existingCount === 0, // First address is always main
  });

  return address;
};

export const updateAddress = async (userId: string, addressId: string, input: any) => {
  const address = await findOrThrow(Address, addressId, 'NOT_FOUND', 'Dirección no encontrada');
  if (address.userId !== userId) throw new ApiError('FORBIDDEN', 'No puedes editar esta dirección', 403);

  await address.update(input);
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
