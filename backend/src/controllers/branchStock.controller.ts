import { Request, Response } from 'express';
import * as stockService from '../services/branchStock.service';
import {
  BranchIngredientQuery,
  BranchStockQuery,
  UpdateBranchIngredientInput,
  UpdateBranchStockInput,
} from '../schemas/branchStock.schema';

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

export const listBranchIngredients = async (req: Request, res: Response) => {
  const result = await stockService.listBranchIngredients(
    req.params.branchId,
    req.query as unknown as BranchIngredientQuery,
  );
  res.json(result);
};

export const updateBranchIngredient = async (req: Request, res: Response) => {
  const result = await stockService.updateBranchIngredient(
    req.params.branchId,
    req.params.ingredientId,
    req.body as UpdateBranchIngredientInput,
  );
  res.json({ data: result });
};
