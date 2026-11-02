import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { assertBranchAccess, assertFullAdmin } from '../utils/permissions';
import * as branchService from '../services/branch.service';
import type { ListBranchesQuery } from '../schemas/branch.schema';

export const listBranches = async (
  req: AuthRequest,
  res: Response,
) => {
  if (req.user?.rol === 'administrador regional' && req.user.branchId) {
    const branch = await branchService.getBranchById(req.user.branchId);
    return res.json({ data: [branch], pagination: { page: 1, limit: 1, total: 1, totalPages: 1 } });
  }
  const result = await branchService.listBranches(req.query as unknown as ListBranchesQuery);
  res.json(result);
};

export const getBranch = async (req: AuthRequest, res: Response) => {
  assertBranchAccess(req.user, req.params.id);
  const branch = await branchService.getBranchById(req.params.id);
  res.json({ data: branch });
};

export const createBranch = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const branch = await branchService.createBranch(req.body);
  res.status(201).json({ data: branch });
};

export const updateBranch = async (req: AuthRequest, res: Response) => {
  assertBranchAccess(req.user, req.params.id);
  const branch = await branchService.updateBranch(req.params.id, req.body);
  res.json({ data: branch });
};

export const deleteBranch = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  await branchService.removeBranch(req.params.id);
  res.status(204).send();
};

export const setBranchStatus = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const branch = await branchService.setBranchActive(req.params.id, req.body.isActive);
  res.json({ data: branch });
};

export const restoreBranch = async (req: AuthRequest, res: Response) => {
  assertFullAdmin(req.user);
  const branch = await branchService.restoreBranch(req.params.id);
  res.json({ data: branch });
};
