import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { assertBranchAccess } from '../utils/permissions';
import { CreatePromotionInput, ListPromotionsQuery, PromotionProductOptionsQuery, UpdatePromotionInput } from '../schemas/promotion.schema';
import * as promotionService from '../services/promotion.service';

export const listPromotions = async (req: AuthRequest, res: Response) => {
    const query = req.query as unknown as ListPromotionsQuery;
    if (req.user?.rol === 'administrador regional' && req.user.branchId) {
        query.branchId = req.user.branchId;
    }
    const promotions = await promotionService.listPromotions(query);
    res.json(promotions);
};

export const listActivePromotions = async (_req: Request, res: Response) => {
    const promotions = await promotionService.getActivePromotions();
    res.json({ data: promotions });
};

export const listPromotionProductOptions = async (req: AuthRequest, res: Response) => {
    const query = req.query as unknown as PromotionProductOptionsQuery;
    if (req.user?.rol === 'administrador regional' && req.user.branchId) {
        query.branchId = req.user.branchId;
    }
    const result = await promotionService.listPromotionProductOptions(query);
    res.json(result);
};

export const getPublicPromotion = async (req: Request, res: Response) => {
    const promotion = await promotionService.getPublicPromotionById(req.params.id);
    res.json({ data: promotion });
};

export const getPromotion = async (req: AuthRequest, res: Response) => {
    const promotion = await promotionService.getPromotionById(req.params.id);
    assertBranchAccess(req.user, (promotion as unknown as { branchId?: string }).branchId);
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