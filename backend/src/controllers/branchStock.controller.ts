import { Request, Response } from 'express';
import * as stockService from '../services/branchStock.service';
import { BranchStockQuery, UpdateBranchStockInput } from '../schemas/branchStock.schema';

export const listBranchStock = async (req: Request, res: Response) => {
  const result = await stockService.listBranchStock(
    req.params.branchId,
    req.query as unknown as BranchStockQuery,
  );
  res.json(result);
};

export const updateBranchStock = async (req: Request, res: Response) => {
  const result = await stockService.updateBranchStock(
    req.params.branchId,
    req.params.productId,
    req.body as UpdateBranchStockInput,
  );
  res.json({ data: result });
};
