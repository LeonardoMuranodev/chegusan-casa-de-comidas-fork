import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import type { AdminScopeRequest } from '../middlewares/adminScope.middleware';
import * as claimService from '../services/claim.service';

export const createClaim = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id || null;
    const { type, subject, description, orderNumber, guestName, guestEmail, guestPhone } = req.body;

    const claim = await claimService.createClaim({
      userId,
      type,
      subject,
      description,
      orderNumber,
      guestName,
      guestEmail,
      guestPhone,
    });

    return res.status(201).json({
      message: 'Tu reclamo ha sido recibido con éxito. Nos pondremos en contacto contigo a la brevedad.',
      claim,
    });
  } catch (error) {
    next(error);
  }
};

export const getClaims = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, type, search, branchId, limit, offset } = req.query;

    const result = await claimService.getClaims(
      {
        status: status as string | undefined,
        type: type as string | undefined,
        search: search as string | undefined,
        branchId: branchId as string | undefined,
        limit: limit ? Number(limit) : undefined,
        offset: offset ? Number(offset) : undefined,
      },
      (req as unknown as AdminScopeRequest).adminScope,
    );

    return res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getClaimById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const claim = await claimService.getClaimById(
      id,
      (req as unknown as AdminScopeRequest).adminScope,
    );
    return res.json(claim);
  } catch (error) {
    next(error);
  }
};

export const updateClaimStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const updatedClaim = await claimService.updateClaimStatus(
      id,
      { status, adminNotes },
      (req as unknown as AdminScopeRequest).adminScope,
    );
    return res.json({
      message: 'Estado del reclamo actualizado correctamente.',
      claim: updatedClaim,
    });
  } catch (error) {
    next(error);
  }
};
