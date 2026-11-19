import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { PANEL_ROLES, ROLES } from '../constants/roles';
import { resolveRegionalBranch } from '../services/adminScope.service';
import { assertFullAdmin } from '../utils/permissions';
import { ListProductsQuery } from '../schemas/product.schema';
import * as productService from '../services/product.service';
import { ApiError } from '../utils/ApiError';

// El panel de administración reutiliza estos endpoints públicos. Para un admin
// el stock se calcula sin filtrar por horario: si las sucursales están cerradas
// igual necesita ver el inventario real (reportes, dashboard, edición).
const isPanelRequest = (req: Request): boolean => {
  const role = (req as AuthRequest).user?.rol;
  return Boolean(role && PANEL_ROLES.includes(role));
};

const getRegionalBranch = async (req: Request) => {
  const user = (req as AuthRequest).user;
  if (user?.rol !== ROLES.REGIONAL_ADMIN) return null;

  const branch = await resolveRegionalBranch(user.id);
  if (!branch) {
    throw new ApiError(
      'REGIONAL_BRANCH_NOT_ASSIGNED',
      'Tu usuario no tiene una sucursal asignada.',
      403,
    );
  }
  return branch;
};

const assertRegionalBranchQuery = (
  regionalBranchId: string,
  requestedBranchId?: string,
) => {
  if (requestedBranchId && requestedBranchId !== regionalBranchId) {
    throw new ApiError(
      'BRANCH_SCOPE_FORBIDDEN',
      'No tenés acceso a los datos de esa sucursal.',
      403,
    );
  }
};

export const listProducts = async (req: Request, res: Response) => {
  const regionalBranch = await getRegionalBranch(req);
  const query = req.query as unknown as ListProductsQuery;

  if (regionalBranch) {
    assertRegionalBranchQuery(regionalBranch.id, query.branchId);
    query.branchId = regionalBranch.id;
  }

  const result = await productService.listProducts(query, {
    onlyOpen: !isPanelRequest(req),
  });
  res.json(result);
};

export const getProduct = async (req: Request, res: Response) => {
  const regionalBranch = await getRegionalBranch(req);
  const product = await productService.getProductById(req.params.id, {
    onlyOpen: !isPanelRequest(req),
    branchId: regionalBranch?.id,
  });

  if (regionalBranch) {
    const data = product as {
      branchProducts?: Array<{ branchId: string; stock: number }>;
      stock?: number;
    };
    const ownBranchProducts = (data.branchProducts ?? []).filter(
      (branchProduct) => branchProduct.branchId === regionalBranch.id,
    );
    data.branchProducts = ownBranchProducts;
    data.stock = ownBranchProducts[0]?.stock ?? 0;
  }

  res.json({ data: product });
};

export const createProduct = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const product = await productService.createProduct(req.body);
  res.status(201).json({ data: product });
};

export const updateProduct = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json({ data: product });
};

export const deleteProduct = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  await productService.removeProduct(req.params.id);
  res.status(204).send();
};

export const setProductStatus = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const product = await productService.setProductAvailability(req.params.id, req.body.isAvailable);
  res.json({ data: product });
};

export const restoreProduct = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const product = await productService.restoreProduct(req.params.id);
  res.json({ data: product });
};

export const updateProductOptions = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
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