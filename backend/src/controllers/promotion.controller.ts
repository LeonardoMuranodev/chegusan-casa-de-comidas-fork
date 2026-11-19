import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { assertBranchAccess } from '../utils/permissions';
import { CreatePromotionInput, ListPromotionsQuery, PromotionProductOptionsQuery, UpdatePromotionInput } from '../schemas/promotion.schema';
import * as promotionService from '../services/promotion.service';
import type { AdminScopeRequest } from '../middlewares/adminScope.middleware';

export const listPromotions = async (req: AdminScopeRequest, res: Response) => {
    const promotions = await promotionService.listPromotions(
        req.query as unknown as ListPromotionsQuery,
        req.adminScope,
    );
    res.json(promotions);
};

export const listActivePromotions = async (req: Request, res: Response) => {
    const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined;
    const promotions = await promotionService.getActivePromotions(new Date(), branchId);
    res.json({ data: promotions });
};

export const listPromotionProductOptions = async (req: AdminScopeRequest, res: Response) => {
    const result = await promotionService.listPromotionProductOptions(
        req.query as unknown as PromotionProductOptionsQuery,
        req.adminScope,
    );
    res.json(result);
};

export const getPublicPromotion = async (req: Request, res: Response) => {
    const promotion = await promotionService.getPublicPromotionById(req.params.id);
    res.json({ data: promotion });
};

export const getPromotion = async (req: AdminScopeRequest, res: Response) => {
    const promotion = await promotionService.getPromotionById(req.params.id, req.adminScope);
    res.json({ data: promotion });
};

export const createPromotion = async (req: AuthRequest, res: Response) => {
    const body = req.body as CreatePromotionInput;
    if (req.user?.rol === 'administrador regional' && req.user.branchId) {
        body.branchId = req.user.branchId;
    }
    const promotion = await promotionService.createPromotion(body);
    res.status(201).json({ data: promotion });
};

export const updatePromotion = async (req: AuthRequest, res: Response) => {
    const existing = await promotionService.getPromotionById(req.params.id);
    assertBranchAccess(req.user, (existing as unknown as { branchId?: string }).branchId);
    const body = req.body as UpdatePromotionInput;
    if (req.user?.rol === 'administrador regional' && req.user.branchId) {
        body.branchId = req.user.branchId;
    }
    const promotion = await promotionService.updatePromotion(req.params.id, body);
    res.json({ data: promotion });
};

export const deletePromotion = async (req: AuthRequest, res: Response) => {
    const existing = await promotionService.getPromotionById(req.params.id);
    assertBranchAccess(req.user, (existing as unknown as { branchId?: string }).branchId);
    await promotionService.removePromotion(req.params.id);
    res.status(204).send();
};