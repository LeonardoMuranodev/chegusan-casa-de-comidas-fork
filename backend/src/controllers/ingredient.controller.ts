import { Request, Response } from 'express';
import * as ingredientService from '../services/ingredient.service';
import { IngredientQuery } from '../schemas/ingredient.schema';

export const listIngredients = async (req: Request, res: Response) => {
  const result = await ingredientService.listIngredients(
    req.query as unknown as IngredientQuery,
  );
  res.json(result);
};

export const getIngredient = async (req: Request, res: Response) => {
  const ingredient = await ingredientService.getIngredientById(req.params.id);
  res.json({ data: ingredient });
};

export const listIngredientProducts = async (req: Request, res: Response) => {
  const data = await ingredientService.listProductsUsingIngredient(req.params.id);
  res.json({ data });
};

export const createIngredient = async (req: Request, res: Response) => {
  const ingredient = await ingredientService.createIngredient(req.body);
  res.status(201).json({ data: ingredient });
};

export const updateIngredient = async (req: Request, res: Response) => {
  const ingredient = await ingredientService.updateIngredient(req.params.id, req.body);
  res.json({ data: ingredient });
};

export const removeIngredient = async (req: Request, res: Response) => {
  await ingredientService.removeIngredient(req.params.id);
  res.status(204).send();
};
