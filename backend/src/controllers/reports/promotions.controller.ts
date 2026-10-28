import { Request, Response } from 'express';
import * as promotionReports from '../../services/reports/promotions.reports';
import type {
  PromotionSalesImpactQuery,
  PromotionsLeastUsedQuery,
  PromotionsMoreUsedQuery,
  PromotionsTopRevenueQuery,
} from '../../schemas/reports/promotions.schema';

export const getMoreUsedPromotions = async (req: Request, res: Response) => {
  const result = await promotionReports.getMoreUsedPromotions(
    req.query as unknown as PromotionsMoreUsedQuery,
  );
  res.json(result);
};

export const getLeastUsedPromotions = async (req: Request, res: Response) => {
  const result = await promotionReports.getLeastUsedPromotions(
    req.query as unknown as PromotionsLeastUsedQuery,
  );
  res.json(result);
};

export const getTopRevenuePromotions = async (req: Request, res: Response) => {
  const result = await promotionReports.getTopRevenuePromotions(
    req.query as unknown as PromotionsTopRevenueQuery,
  );
  res.json(result);
};

export const getPromotionSalesImpact = async (req: Request, res: Response) => {
  const result = await promotionReports.getPromotionSalesImpact(
    req.query as unknown as PromotionSalesImpactQuery,
  );
  res.json(result);
};
