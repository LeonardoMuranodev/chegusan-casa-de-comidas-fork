import { Request, Response } from 'express';
import * as categoryService from '../services/category.service';
import type { ListCategoriesQuery } from '../schemas/category.schema';

export const listCategories = async (
  req: Request<unknown, unknown, unknown, ListCategoriesQuery>,
  res: Response,
) => {
  const result = await categoryService.listCategories(req.query);
  res.json(result);
};

export const getCategory = async (req: Request, res: Response) => {
  const category = await categoryService.getCategoryById(req.params.id);
  res.json({ data: category });
};

export const createCategory = async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({ data: category });
};

export const updateCategory = async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.json({ data: category });
};

export const deleteCategory = async (req: Request, res: Response) => {
  await categoryService.removeCategory(req.params.id);
  res.status(204).send();
};

export const setCategoryStatus = async (req: Request, res: Response) => {
  const category = await categoryService.setCategoryActive(req.params.id, req.body.isActive);
  res.json({ data: category });
};

export const restoreCategory = async (req: Request, res: Response) => {
  const category = await categoryService.restoreCategory(req.params.id);
  res.json({ data: category });
};
