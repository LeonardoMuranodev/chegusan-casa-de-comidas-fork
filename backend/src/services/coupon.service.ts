import { Op, WhereOptions } from 'sequelize';
import { Coupon, Order, OrderPromotion } from '../models';
import { ApiError } from '../utils/ApiError';
import { buildPaginatedResponse } from '../utils/pagination';
import { getOrderStatusConfig } from './orderStatus.service';
import {
  CouponQuery,
  CreateCouponInput,
  UpdateCouponInput,
  ValidateCouponInput,
} from '../schemas/coupon.schema';

export const listCoupons = async (query: CouponQuery) => {
  const { page, limit, search, isActive } = query;
  // `WhereOptions` no declara índices con símbolos (`Op.or`), aunque Sequelize
  // los acepta en runtime; la firma extra sólo habilita esa clave.
  const where: WhereOptions<Coupon> & { [key: symbol]: unknown } = {};

  if (search) {
    where[Op.or] = [
      { code: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
    ];
  }

  if (isActive !== undefined && isActive !== '') {
    where.isActive = isActive === 'true';
  }

  const { rows, count } = await Coupon.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  return buildPaginatedResponse(rows, page, limit, count);
};

export const getCouponById = async (id: string) => {
  const coupon = await Coupon.findByPk(id);
  if (!coupon) {
    throw new ApiError('COUPON_NOT_FOUND', 'Cupón no encontrado.', 404);
  }
  return coupon;
};

export const createCoupon = async (input: CreateCouponInput) => {
  const code = input.code.trim().toUpperCase();
  const existing = await Coupon.findOne({ where: { code } });
  if (existing) {
    throw new ApiError('COUPON_ALREADY_EXISTS', `El cupón "${code}" ya existe.`, 409);
  }

  return Coupon.create({
    ...input,
    code,
    currentUses: 0,
  });
};

export const updateCoupon = async (id: string, input: UpdateCouponInput) => {
  const coupon = await getCouponById(id);

  if (input.code && input.code !== coupon.code) {
    const existing = await Coupon.findOne({
      where: { code: input.code, id: { [Op.ne]: id } },
    });
    if (existing) {
      throw new ApiError('COUPON_ALREADY_EXISTS', `El cupón "${input.code}" ya existe.`, 409);
    }
  }

  await coupon.update(input);
  return coupon;
};

export const toggleCouponActive = async (id: string) => {
  const coupon = await getCouponById(id);
  await coupon.update({ isActive: !coupon.isActive });
  return coupon;
};

export const deleteCoupon = async (id: string) => {
  const coupon = await getCouponById(id);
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

const formatDateDMY = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
};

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
