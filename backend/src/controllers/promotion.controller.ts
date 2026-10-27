import { Request, Response } from 'express';
import { ListPromotionsQuery, PromotionProductOptionsQuery } from '../schemas/promotion.schema';
import * as promotionService from '../services/promotion.service';

export const listPromotions = async (req: Request, res: Response) => {
    const promotions = await promotionService.listPromotions(req.query as unknown as ListPromotionsQuery);
    res.json(promotions);
};

export const listActivePromotions = async (_req: Request, res: Response) => {
    const promotions = await promotionService.getActivePromotions();
    res.json({ data: promotions });
};

export const listPromotionProductOptions = async (req: Request, res: Response) => {
    const result = await promotionService.listPromotionProductOptions(
        req.query as unknown as PromotionProductOptionsQuery,
    );
    res.json(result);
};

export const getPublicPromotion = async (req: Request, res: Response) => {
    const promotion = await promotionService.getPublicPromotionById(req.params.id);
    res.json({ data: promotion });
};

export const getPromotion = async (req: Request, res: Response) => {
    const promotion = await promotionService.getPromotionById(req.params.id);
    res.json({ data: promotion });
};

export const createPromotion = async (req: Request, res: Response) => {
    const promotion = await promotionService.createPromotion(req.body);
    res.status(201).json({ data: promotion });
};

export const updatePromotion = async (req: Request, res: Response) => {
    const promotion = await promotionService.updatePromotion(req.params.id, req.body);
    res.json({ data: promotion });
};

export const deletePromotion = async (req: Request, res: Response) => {
    await promotionService.removePromotion(req.params.id);
    res.status(204).send();
};