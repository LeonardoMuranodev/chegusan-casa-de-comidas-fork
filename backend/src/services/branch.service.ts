import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import {
  Branch,
  BranchIngredient,
  BranchProduct,
  BranchSchedule,
  Ingredient,
  Product,
} from '../models';
import { CreateBranchInput, ListBranchesQuery, UpdateBranchInput } from '../schemas/branch.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { geocodeAddress } from '../utils/geocode';

const BRANCH_ATTRIBUTES = [
  'id',
  'name',
  'street',
  'number',
  'city',
  'phone',
  'imageUrl',
  'latitude',
  'longitude',
  'isActive',
  'createdAt',
  'updatedAt',
];

const SCHEDULE_INCLUDE = {
  model: BranchSchedule,
  as: 'schedules',
  attributes: ['id', 'branchId', 'dayOfWeek', 'openingTime', 'closingTime'],
};

const resolveCoordinates = async (
  street: string | undefined,
  number: string | undefined,
  city: string | undefined,
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): Promise<{ latitude: number | null; longitude: number | null }> => {
  if (latitude != null && longitude != null) return { latitude, longitude };
  if (street && number && city) {
    const coords = await geocodeAddress(`${street} ${number}, ${city}`);
    return coords;
  }
  return { latitude: latitude ?? null, longitude: longitude ?? null };
};

export const listBranches = async (query: ListBranchesQuery) => {
  const { page = 1, limit = 20, isActive, search } = query;

  const where: Record<string, unknown> = {};
  if (isActive !== undefined) where.isActive = isActive;
  if (search) {
    (where as Record<symbol, unknown>)[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { street: { [Op.iLike]: `%${search}%` } },
      { city: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const [rows, count] = await Promise.all([
    Branch.findAll({
      where,
      attributes: BRANCH_ATTRIBUTES,
      include: [SCHEDULE_INCLUDE],
      order: [['name', 'ASC']],
      limit,
      offset: (page - 1) * limit,
    }),
    Branch.count({ where }),
  ]);

  return buildPaginatedResponse(rows, page, limit, count);
};

export const getBranchById = async (id: string) => {
  const branch = await findOrThrow(Branch, id, 'BRANCH_NOT_FOUND', 'Sucursal no encontrada.');
  return branch.reload({ attributes: BRANCH_ATTRIBUTES, include: [SCHEDULE_INCLUDE] });
};

export const createBranch = async (input: CreateBranchInput) => {
  const existing = await Branch.findOne({ where: { name: input.name }, attributes: ['id'], paranoid: false });
  if (existing) throw new ApiError('BRANCH_NAME_EXISTS', 'Ya existe una sucursal con ese nombre.', 409);

  let latitude = input.latitude ?? null;
  let longitude = input.longitude ?? null;
  if ((latitude == null || longitude == null) && input.street && input.number && input.city) {
    const coords = await resolveCoordinates(input.street, input.number, input.city, latitude, longitude);
    latitude = coords.latitude;
    longitude = coords.longitude;
  }

  const branchId = await sequelize.transaction(async (transaction) => {
    const branch = await Branch.create(
      {
        name: input.name,
        street: input.street,
        number: input.number,
        city: input.city,
        phone: input.phone,
        imageUrl: input.imageUrl,
        latitude,
        longitude,
        isActive: input.isActive ?? true,
      },
      { transaction },
    );

    await BranchSchedule.bulkCreate(
      input.schedules.map((s) => ({
        branchId: branch.id,
        dayOfWeek: s.dayOfWeek,
        openingTime: s.openingTime,
        closingTime: s.closingTime,
      })),
      { transaction },
    );

    // Una sucursal nueva nace con el catálogo activo asignado y stock 0: el
    // admin sólo tiene que cargar el inventario de ingredientes. Los productos
    // e ingredientes pausados no se provisionan (se asignan a mano si se
    // reactivan más adelante).
    const [products, ingredients] = await Promise.all([
      Product.findAll({
        where: { isAvailable: true },
        attributes: ['id'],
        transaction,
      }),
      Ingredient.findAll({
        where: { isActive: true },
        attributes: ['id', 'minStockAlertDefault'],
        transaction,
      }),
    ]);

    if (products.length > 0) {
      await BranchProduct.bulkCreate(
        products.map((product) => ({
          branchId: branch.id,
          productId: product.id,
          stock: 0,
          minStockAlert: 5,
          isAvailable: true,
        })),
        { transaction },
      );
    }

    if (ingredients.length > 0) {
      await BranchIngredient.bulkCreate(
        ingredients.map((ingredient) => ({
          branchId: branch.id,
          ingredientId: ingredient.id,
          stock: 0,
          minStockAlert: ingredient.minStockAlertDefault,
          isAvailable: true,
        })),
        { transaction },
      );
    }

    return branch.id;
  });

  return getBranchById(branchId);
};

export const updateBranch = async (id: string, input: UpdateBranchInput) => {
  const branch = await findOrThrow(Branch, id, 'BRANCH_NOT_FOUND', 'Sucursal no encontrada.');

  if (input.name && input.name !== branch.name) {
    const dup = await Branch.findOne({ where: { name: input.name }, attributes: ['id'], paranoid: false });
    if (dup) throw new ApiError('BRANCH_NAME_EXISTS', 'Ya existe una sucursal con ese nombre.', 409);
  }

  const data: Record<string, unknown> = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.street !== undefined) data.street = input.street;
  if (input.number !== undefined) data.number = input.number;
  if (input.city !== undefined) data.city = input.city;
  if (input.phone !== undefined) data.phone = input.phone;
  if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  // Si cambia address y no manda coords explícitas, re-geocodificar siempre (coords derivadas de address)
  const hasExplicitLatLng = input.latitude !== undefined || input.longitude !== undefined;
  if (input.latitude !== undefined) data.latitude = input.latitude;
  if (input.longitude !== undefined) data.longitude = input.longitude;

  if ((input.street || input.number || input.city) && !hasExplicitLatLng) {
    const addressString = `${input.street ?? branch.street} ${input.number ?? branch.number}, ${input.city ?? branch.city}`;
    const coords = await geocodeAddress(addressString);
    data.latitude = coords.latitude;
    data.longitude = coords.longitude;
  }

  if (Object.keys(data).length > 0) await branch.update(data);

  if (input.schedules !== undefined) {
    await BranchSchedule.destroy({ where: { branchId: id } });
    if (input.schedules?.length) {
      await BranchSchedule.bulkCreate(
        input.schedules.map((s) => ({
          branchId: id,
          dayOfWeek: s.dayOfWeek,
          openingTime: s.openingTime,
          closingTime: s.closingTime,
        })),
      );
    }
  }

  return getBranchById(id);
};

export const removeBranch = async (id: string): Promise<void> => {
  const branch = await findOrThrow(Branch, id, 'BRANCH_NOT_FOUND', 'Sucursal no encontrada.');

  await branch.destroy();
};

export const setBranchActive = async (id: string, isActive: boolean) => {
  const branch = await findOrThrow(Branch, id, 'BRANCH_NOT_FOUND', 'Sucursal no encontrada.');
  await branch.update({ isActive });
  return getBranchById(id);
};

export const restoreBranch = async (id: string) => {
  const branch = await Branch.findOne({ where: { id }, paranoid: false });
  if (!branch) {
    throw new ApiError('BRANCH_NOT_FOUND', 'Sucursal no encontrada.', 404);
  }
  await branch.restore();
  return getBranchById(id);
};
