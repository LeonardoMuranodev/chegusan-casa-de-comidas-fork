import { Op, WhereOptions } from 'sequelize';
import { Branch, Coupon, Order, OrderPromotion } from '../models';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';
import { formatDateDMY } from '../utils/formatDate';
import { buildPaginatedResponse } from '../utils/pagination';
import { getOrderStatusConfig } from './orderStatus.service';
import { AdminScope, assertBranchAccess } from './adminScope.service';
import {
  CouponQuery,
  CreateCouponInput,
  UpdateCouponInput,
  ValidateCouponInput,
} from '../schemas/coupon.schema';

export const listCoupons = async (
  query: CouponQuery,
  scope?: AdminScope,
) => {
  const { page, limit, search, isActive } = query;
  // `WhereOptions` no declara índices con símbolos (`Op.or`), aunque Sequelize
  // los acepta en runtime; la firma extra sólo habilita esa clave.
  const where: WhereOptions<Coupon> & { [key: symbol]: unknown } = {};
  const and: Array<WhereOptions<Coupon> & { [key: symbol]: unknown }> = [];

  if (scope?.type === 'branch') {
    if (query.branchId) assertBranchAccess(scope, query.branchId);
    and.push({
      [Op.or]: [{ branchId: null }, { branchId: scope.branchId }],
    });
  } else if (query.branchId) {
    and.push({ branchId: query.branchId });
  }

  if (search) {
    and.push({
      [Op.or]: [
        { code: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ],
    });
  }

  if (isActive !== undefined && isActive !== '') {
    where.isActive = isActive === 'true';
  }

  if (and.length > 0) where[Op.and] = and;

  const { rows, count } = await Coupon.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  return buildPaginatedResponse(rows, page, limit, count);
};

const assertCouponReadable = (coupon: Coupon, scope?: AdminScope) => {
  if (
    scope?.type === 'branch' &&
    coupon.branchId &&
    coupon.branchId !== scope.branchId
  ) {
    throw new ApiError('COUPON_NOT_FOUND', 'Cupón no encontrado.', 404);
  }
};

const assertCouponManageable = (coupon: Coupon, scope?: AdminScope) => {
  if (scope?.type === 'branch' && coupon.branchId !== scope.branchId) {
    throw new ApiError('COUPON_NOT_FOUND', 'Cupón no encontrado.', 404);
  }
};

const ensureBranchExists = async (branchId: string) => {
  const branch = await Branch.findByPk(branchId, { attributes: ['id'] });
  if (!branch) {
    throw new ApiError(
      'BRANCH_NOT_FOUND',
      'La sucursal indicada no existe.',
      400,
    );
  }
};

const resolveCouponBranchId = async (
  branchId: string | null | undefined,
  scope?: AdminScope,
) => {
  if (scope?.type === 'branch') {
    if (branchId && branchId !== scope.branchId) {
      throw new ApiError(
        'BRANCH_SCOPE_FORBIDDEN',
        'No podés crear cupones para otra sucursal.',
        403,
      );
    }
    return scope.branchId;
  }

  if (!branchId) return null;
  await ensureBranchExists(branchId);
  return branchId;
};

export const getCouponById = async (id: string, scope?: AdminScope) => {
  const coupon = await findOrThrow(
    Coupon,
    id,
    'COUPON_NOT_FOUND',
    'Cupón no encontrado.',
  );
  assertCouponReadable(coupon, scope);
  return coupon;
};

export const createCoupon = async (
  input: CreateCouponInput,
  scope?: AdminScope,
) => {
  const code = input.code.trim().toUpperCase();
  const existing = await Coupon.findOne({ where: { code } });
  if (existing) {
    throw new ApiError('COUPON_ALREADY_EXISTS', `El cupón "${code}" ya existe.`, 409);
  }

  const branchId = await resolveCouponBranchId(input.branchId, scope);

  return Coupon.create({
    ...input,
    branchId,
    code,
    currentUses: 0,
  });
};

export const updateCoupon = async (
  id: string,
  input: UpdateCouponInput,
  scope?: AdminScope,
) => {
  const coupon = await getCouponById(id);
  assertCouponManageable(coupon, scope);

  let branchId: string | null | undefined;
  if (input.branchId !== undefined) {
    branchId = await resolveCouponBranchId(input.branchId, scope);
  }

  if (input.code && input.code !== coupon.code) {
    const existing = await Coupon.findOne({
      where: { code: input.code, id: { [Op.ne]: id } },
    });
    if (existing) {
      throw new ApiError('COUPON_ALREADY_EXISTS', `El cupón "${input.code}" ya existe.`, 409);
    }
  }

  await coupon.update({
    ...input,
    ...(branchId !== undefined ? { branchId } : {}),
  });
  return coupon;
};

export const toggleCouponActive = async (id: string, scope?: AdminScope) => {
  const coupon = await getCouponById(id);
  assertCouponManageable(coupon, scope);
  await coupon.update({ isActive: !coupon.isActive });
  return coupon;
};

export const deleteCoupon = async (id: string, scope?: AdminScope) => {
  const coupon = await getCouponById(id);
  assertCouponManageable(coupon, scope);
  // Si ya tiene usos en pedidos, no borramos físico para no romper historial
  const usages = await OrderPromotion.count({
    where: { couponId: coupon.id, promotionType: 'coupon' },
  });

  if (usages > 0) {
    await coupon.update({ isActive: false });
    return { id, deleted: false, deactivated: true, message: 'El cupón tiene compras asociadas. Se ha desactivado.' };
  }

  await coupon.destroy();
  return { id, deleted: true, deactivated: false, message: 'Cupón eliminado exitosamente.' };
};

export interface CouponValidationResult {
  valid: boolean;
  coupon: {
    id: string;
    code: string;
    description: string | null;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minOrderAmount: number;
  };
  calculatedDiscount: number;
  message: string;
}

export const validateCoupon = async (
  input: ValidateCouponInput,
  userId?: string | null,
): Promise<CouponValidationResult> => {
  const code = input.code.trim().toUpperCase();
  const subtotal = input.subtotal;

  const coupon = await Coupon.findOne({ where: { code } });
  if (!coupon) {
    throw new ApiError('COUPON_NOT_FOUND', 'El código de descuento ingresado no existe.', 404);
  }

  if (coupon.branchId && coupon.branchId !== input.branchId) {
    throw new ApiError(
      'COUPON_NOT_AVAILABLE_IN_BRANCH',
      'Este cupón no está disponible para la sucursal de tu pedido.',
      400,
    );
  }

  if (!coupon.isActive) {
    throw new ApiError('COUPON_INACTIVE', 'Este cupón se encuentra inactivo actualmente.', 400);
  }

  const todayStr = new Date().toISOString().split('T')[0];
  if (coupon.startDate && todayStr < coupon.startDate) {
    throw new ApiError('COUPON_NOT_STARTED', `Este cupón recién estará vigente a partir del ${formatDateDMY(coupon.startDate)}.`, 400);
  }

  if (coupon.endDate && todayStr > coupon.endDate) {
    throw new ApiError('COUPON_EXPIRED', `Este cupón expiró el ${formatDateDMY(coupon.endDate)}.`, 400);
  }

  if (coupon.maxUsesGlobal != null && coupon.currentUses >= coupon.maxUsesGlobal) {
    throw new ApiError('COUPON_GLOBAL_LIMIT_EXCEEDED', 'Este cupón ha alcanzado el límite máximo de usos disponibles.', 400);
  }

  if (coupon.minOrderAmount > 0 && subtotal < coupon.minOrderAmount) {
    throw new ApiError(
      'COUPON_MIN_AMOUNT_NOT_MET',
      `Este cupón requiere una compra mínima de $${Number(coupon.minOrderAmount).toLocaleString('es-AR')} (tu subtotal actual es $${Number(subtotal).toLocaleString('es-AR')}).`,
      400,
    );
  }

  if (userId) {
    const statusConfig = await getOrderStatusConfig();
    const userUsageCount = await OrderPromotion.count({
      where: {
        couponId: coupon.id,
        promotionType: 'coupon',
      },
      include: [
        {
          model: Order,
          as: 'order',
          where: {
            userId,
            currentStatus: { [Op.notIn]: statusConfig.nonSale },
          },
        },
      ],
    });

    if (userUsageCount >= coupon.maxUsesPerUser) {
      throw new ApiError(
        'COUPON_USER_LIMIT_EXCEEDED',
        `Ya has utilizado este cupón en un pedido anterior (límite: ${coupon.maxUsesPerUser} uso por persona).`,
        400,
      );
    }
  }

  let calculatedDiscount = 0;
  if (coupon.discountType === 'percentage') {
    calculatedDiscount = Math.round(((subtotal * coupon.discountValue) / 100) * 100) / 100;
  } else {
    calculatedDiscount = Math.min(subtotal, Number(coupon.discountValue));
  }

  const discountFormatted =
    coupon.discountType === 'percentage'
      ? `${coupon.discountValue}% OFF`
      : `$${Number(coupon.discountValue).toLocaleString('es-AR')} OFF`;

  return {
    valid: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minOrderAmount: Number(coupon.minOrderAmount),
    },
    calculatedDiscount,
    message: `¡Cupón "${coupon.code}" aplicado con éxito! (${discountFormatted})`,
  };
};
