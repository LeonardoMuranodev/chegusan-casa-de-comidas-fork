import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import {
  Branch,
  BranchIngredient,
  BranchProduct,
  BranchSchedule,
  Ingredient,
  Product,
  Role,
  User,
} from '../models';
import { CreateBranchInput, ListBranchesQuery, UpdateBranchInput } from '../schemas/branch.schema';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { findOrThrow } from '../utils/findOrThrow';
import { geocodeAddress } from '../utils/geocode';
import { ROLES } from '../constants/roles';
import { deleteImageByUrl } from './imageStorage.service';
import { INGREDIENTS as DEMO_INGREDIENTS } from '../seeders/constants/demoMenu';
import {
  AdminScope,
  resolveFallbackAdmin,
} from './adminScope.service';

const INITIAL_INGREDIENT_STOCK = new Map(
  DEMO_INGREDIENTS.map(({ name, stock }) => [name, stock]),
);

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
  'regionalAdminId',
  'createdAt',
  'updatedAt',
];

const REGIONAL_ADMIN_INCLUDE = {
  model: User,
  as: 'regionalAdmin',
  attributes: ['id', 'first_name', 'last_name', 'email', 'isActive'],
  required: false,
};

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

type EffectiveManager = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  source: 'regional' | 'fallback';
};

const managerFromUser = (
  user: User,
  source: EffectiveManager['source'],
): EffectiveManager => ({
  id: user.id,
  firstName: user.first_name,
  lastName: user.last_name,
  email: user.email,
  source,
});

const toBranchDto = (branch: Branch, fallback: User | null) => {
  const json = branch.toJSON() as Record<string, unknown>;
  const regional = branch.regionalAdmin;
  const regionalIsActive = Boolean(regional?.isActive);

  let effectiveManager: EffectiveManager | null = null;
  let managerWarning: string | null = null;

  if (regional && regionalIsActive) {
    effectiveManager = managerFromUser(regional, 'regional');
  } else if (fallback) {
    effectiveManager = managerFromUser(fallback, 'fallback');
    if (regional) {
      managerWarning =
        'El administrador regional asignado está inactivo; se muestra el administrador de respaldo.';
    }
  } else {
    managerWarning =
      'No hay administrador regional activo ni administrador de respaldo configurado.';
  }

  return {
    ...json,
    effectiveManager,
    managerSource: effectiveManager?.source ?? null,
    managerWarning,
  };
};

const loadRegionalAdmin = async (userId: string, branchId?: string) => {
  const user = await User.findOne({
    where: { id: userId, isActive: true },
    include: [
      {
        model: Role,
        as: 'role',
        attributes: ['id', 'name'],
        where: { name: ROLES.REGIONAL_ADMIN },
        required: true,
      },
    ],
  });

  if (!user) {
    throw new ApiError(
      'REGIONAL_ADMIN_NOT_FOUND',
      'El usuario seleccionado no existe, está inactivo o no tiene el rol de administrador regional.',
      400,
    );
  }

  const assignment = await Branch.findOne({
    where: {
      regionalAdminId: userId,
      ...(branchId ? { id: { [Op.ne]: branchId } } : {}),
    },
    attributes: ['id', 'name'],
  });

  if (assignment) {
    throw new ApiError(
      'REGIONAL_ADMIN_ALREADY_ASSIGNED',
      `El administrador regional ya está asignado a la sucursal ${assignment.name}.`,
      409,
    );
  }

  return user;
};

const ensureFallbackAvailable = async () => {
  const fallback = await resolveFallbackAdmin();
  if (!fallback) {
    throw new ApiError(
      'FALLBACK_ADMIN_NOT_AVAILABLE',
      'No hay administrador regional asignado y el administrador de respaldo no está disponible.',
      409,
    );
  }
  return fallback;
};

export const listBranches = async (
  query: ListBranchesQuery,
  scope?: AdminScope,
) => {
  const { page = 1, limit = 20, isActive, search, withoutRegionalAdmin } = query;

  const where: Record<string | symbol, unknown> = {};
  if (scope?.type === 'branch') where.id = scope.branchId;
  if (isActive !== undefined) where.isActive = isActive;
  if (withoutRegionalAdmin) where.regionalAdminId = null;
  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { street: { [Op.iLike]: `%${search}%` } },
      { city: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const [rows, count] = await Promise.all([
    Branch.findAll({
      where,
      attributes: BRANCH_ATTRIBUTES,
      include: [REGIONAL_ADMIN_INCLUDE, SCHEDULE_INCLUDE],
      order: [['name', 'ASC']],
      limit,
      offset: (page - 1) * limit,
    }),
    Branch.count({ where }),
  ]);

  const needsFallback = rows.some(
    (branch) => !branch.regionalAdmin?.isActive,
  );
  const fallback = needsFallback ? await resolveFallbackAdmin() : null;

  return buildPaginatedResponse(
    rows.map((branch) => toBranchDto(branch, fallback)),
    page,
    limit,
    count,
  );
};

export const getBranchById = async (id: string) => {
  const branch = await findOrThrow(Branch, id, 'BRANCH_NOT_FOUND', 'Sucursal no encontrada.');
  await branch.reload({
    attributes: BRANCH_ATTRIBUTES,
    include: [REGIONAL_ADMIN_INCLUDE, SCHEDULE_INCLUDE],
  });
  const fallback = branch.regionalAdmin?.isActive
    ? null
    : await resolveFallbackAdmin();
  return toBranchDto(branch, fallback);
};

export const createBranch = async (input: CreateBranchInput) => {
  const existing = await Branch.findOne({ where: { name: input.name }, attributes: ['id'], paranoid: false });
  if (existing) throw new ApiError('BRANCH_NAME_EXISTS', 'Ya existe una sucursal con ese nombre.', 409);

  const regionalAdminId = input.regionalAdminId ?? null;
  const regionalAdmin = regionalAdminId
    ? await loadRegionalAdmin(regionalAdminId)
    : null;
  if (!regionalAdminId) await ensureFallbackAvailable();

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
        regionalAdminId,
      },
      { transaction },
    );

    if (regionalAdmin) {
      await regionalAdmin.update({ branchId: branch.id }, { transaction });
    }

    await BranchSchedule.bulkCreate(
      input.schedules.map((s) => ({
        branchId: branch.id,
        dayOfWeek: s.dayOfWeek,
        openingTime: s.openingTime,
        closingTime: s.closingTime,
      })),
      { transaction },
    );

    // Una sucursal nueva nace con el catálogo activo asignado y el stock inicial
    // canónico de ingredientes. Los productos e ingredientes pausados no se
    // provisionan (se asignan a mano si se reactivan más adelante).
    const [products, ingredients] = await Promise.all([
      Product.findAll({
        where: { isAvailable: true },
        attributes: ['id'],
        transaction,
      }),
      Ingredient.findAll({
        where: { isActive: true },
        attributes: ['id', 'name', 'minStockAlertDefault'],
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
          stock: INITIAL_INGREDIENT_STOCK.get(ingredient.name) ?? 0,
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
  const previousImageUrl = branch.imageUrl;

  if (input.name && input.name !== branch.name) {
    const dup = await Branch.findOne({ where: { name: input.name }, attributes: ['id'], paranoid: false });
    if (dup) throw new ApiError('BRANCH_NAME_EXISTS', 'Ya existe una sucursal con ese nombre.', 409);
  }

  const data: Record<string, unknown> = {};

  let regionalAdmin: User | null = null;
  if (input.regionalAdminId !== undefined) {
    if (input.regionalAdminId) {
      regionalAdmin = await loadRegionalAdmin(input.regionalAdminId, id);
    } else {
      await ensureFallbackAvailable();
    }
    data.regionalAdminId = input.regionalAdminId;
  }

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

  if (regionalAdmin) {
    await regionalAdmin.update({ branchId: id });
  }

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

  if (input.imageUrl !== undefined && input.imageUrl !== previousImageUrl) {
    await deleteImageByUrl(previousImageUrl);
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
