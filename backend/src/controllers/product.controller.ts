import { Request, Response } from 'express';
import { ListProductsQuery } from '../schemas/product.schema';
import * as productService from '../services/product.service';

export const listProducts = async (req: Request, res: Response) => {
  const result = await productService.listProducts(req.query as unknown as ListProductsQuery);
  res.json(result);
};

export const getProduct = async (req: Request, res: Response) => {
  const product = await productService.getProductById(req.params.id);
  res.json({ data: product });
};

export const createProduct = async (req: Request, res: Response) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ data: product });
};

export const updateProduct = async (req: Request, res: Response) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json({ data: product });
};

export const deleteProduct = async (req: Request, res: Response) => {
  await productService.removeProduct(req.params.id);
  res.status(204).send();
};

export const setProductStatus = async (req: Request, res: Response) => {
  const product = await productService.setProductAvailability(req.params.id, req.body.isAvailable);
  res.json({ data: product });
};

export const restoreProduct = async (req: Request, res: Response) => {
  const product = await productService.restoreProduct(req.params.id);
  res.json({ data: product });
};

export const updateProductOptions = async (req: Request, res: Response) => {
  const product = await productService.replaceProductOptions(req.params.id, req.body);
  res.json({ data: product });
};

export const updateProductRecipe = async (req: Request, res: Response) => {
  const product = await productService.replaceProductRecipe(req.params.id, req.body);
  res.json({ data: product });
};

export const getProductRecipe = async (req: Request, res: Response) => {
  const product = await productService.getProductById(req.params.id);
  res.json({ data: (product as { recipe?: unknown }).recipe ?? [] });
};