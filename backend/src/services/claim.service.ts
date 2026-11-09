import { Op, WhereOptions } from 'sequelize';
import { Claim } from '../models/Claim';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';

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

export const createClaim = async (data: CreateClaimInput) => {
  if (!data.userId && !data.guestEmail) {
    throw new ApiError('MISSING_CONTACT_INFO', 'Debes proporcionar un email de contacto para dar seguimiento al reclamo.', 400);
  }

  return await Claim.create({
    userId: data.userId || null,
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

export const getClaims = async (filters: {
  status?: string;
  type?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) => {
  // `WhereOptions` no declara índices con símbolos (`Op.or`), aunque Sequelize
  // los acepta en runtime; la firma extra sólo habilita esa clave.
  const where: WhereOptions<Claim> & { [key: symbol]: unknown } = {};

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

export const getClaimById = async (id: string) => {
  const claim = await Claim.findByPk(id, {
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'avatar_url'],
      },
    ],
  });

  if (!claim) {
    throw new ApiError('CLAIM_NOT_FOUND', 'El reclamo especificado no existe.', 404);
  }

  return claim;
};

export const updateClaimStatus = async (
  id: string,
  updateData: { status: string; adminNotes?: string | null }
) => {
  const claim = await getClaimById(id);

  claim.status = updateData.status;
  if (updateData.adminNotes !== undefined) {
    claim.adminNotes = updateData.adminNotes;
  }

  await claim.save();
  return claim;
};
