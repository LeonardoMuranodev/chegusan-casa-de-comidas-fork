import { Op, WhereOptions } from 'sequelize';
import { Claim } from '../models/Claim';
import { User } from '../models/User';
import { Order } from '../models/Order';
import { AdminScope, assertBranchAccess } from './adminScope.service';
import { ApiError } from '../utils/ApiError';
import { findOrThrow } from '../utils/findOrThrow';

export interface CreateClaimInput {
  userId?: string | null;
  type: string;
  subject: string;
  description: string;
  orderNumber?: string | null;
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const resolveClaimBranchId = async (data: CreateClaimInput) => {
  if (data.orderNumber && UUID_REGEX.test(data.orderNumber)) {
    const order = await Order.findByPk(data.orderNumber, {
      attributes: ['branchId'],
    });
    if (order?.branchId) return order.branchId;
  }

  if (data.userId) {
    const user = await User.findByPk(data.userId, {
      attributes: ['branchId'],
    });
    if (user?.branchId) return user.branchId;
  }

  return null;
};

export const createClaim = async (data: CreateClaimInput) => {
  if (!data.userId && !data.guestEmail) {
    throw new ApiError('MISSING_CONTACT_INFO', 'Debes proporcionar un email de contacto para dar seguimiento al reclamo.', 400);
  }

  const branchId = await resolveClaimBranchId(data);

  return await Claim.create({
    userId: data.userId || null,
    branchId,
    type: data.type,
    subject: data.subject,
    description: data.description,
    orderNumber: data.orderNumber || null,
    guestName: data.guestName || null,
    guestEmail: data.guestEmail || null,
    guestPhone: data.guestPhone || null,
    status: 'PENDIENTE',
  });
};

export const getClaims = async (
  filters: {
    status?: string;
    type?: string;
    search?: string;
    branchId?: string;
    limit?: number;
    offset?: number;
  },
  scope?: AdminScope,
) => {
  // `WhereOptions` no declara índices con símbolos (`Op.or`), aunque Sequelize
  // los acepta en runtime; la firma extra sólo habilita esa clave.
  const where: WhereOptions<Claim> & { [key: symbol]: unknown } = {};

  if (scope?.type === 'branch') {
    if (filters.branchId) assertBranchAccess(scope, filters.branchId);
    where.branchId = scope.branchId;
  } else if (filters.branchId) {
    where.branchId = filters.branchId;
  }

  if (filters.status && filters.status !== 'TODOS') {
    where.status = filters.status;
  }

  if (filters.type && filters.type !== 'TODOS') {
    where.type = filters.type;
  }

  if (filters.search && filters.search.trim() !== '') {
    const term = `%${filters.search.trim()}%`;
    where[Op.or] = [
      { subject: { [Op.iLike]: term } },
      { description: { [Op.iLike]: term } },
      { guestName: { [Op.iLike]: term } },
      { guestEmail: { [Op.iLike]: term } },
      { orderNumber: { [Op.iLike]: term } },
    ];
  }

  const limit = filters.limit ?? 20;
  const offset = filters.offset ?? 0;

  const { rows, count } = await Claim.findAndCountAll({
    where,
    limit,
    offset,
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'avatar_url'],
      },
    ],
  });

  return { claims: rows, total: count, limit, offset };
};

export const getClaimById = async (id: string, scope?: AdminScope) => {
  const claim = await findOrThrow(
    Claim,
    id,
    'CLAIM_NOT_FOUND',
    'El reclamo especificado no existe.',
    404,
    {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'avatar_url'],
        },
      ],
    },
  );

  if (scope?.type === 'branch' && claim.branchId !== scope.branchId) {
    throw new ApiError(
      'CLAIM_NOT_FOUND',
      'El reclamo especificado no existe.',
      404,
    );
  }

  return claim;
};

export const updateClaimStatus = async (
  id: string,
  updateData: { status: string; adminNotes?: string | null },
  scope?: AdminScope,
) => {
  const claim = await getClaimById(id, scope);

  claim.status = updateData.status;
  if (updateData.adminNotes !== undefined) {
    claim.adminNotes = updateData.adminNotes;
  }

  await claim.save();
  return claim;
};
