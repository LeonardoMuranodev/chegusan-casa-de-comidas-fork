import { Request, Response } from 'express';
import * as branchService from '../services/branch.service';
import type { ListBranchesQuery } from '../schemas/branch.schema';
import type { AdminScopeRequest } from '../middlewares/adminScope.middleware';

export const listBranches = async (
  req: Request<unknown, unknown, unknown, ListBranchesQuery>,
  res: Response,
) => {
  const result = await branchService.listBranches(
    req.query,
    (req as unknown as AdminScopeRequest).adminScope,
  );
  res.json(result);
};

export const getBranch = async (req: Request, res: Response) => {
  const branch = await branchService.getBranchById(req.params.id);
  res.json({ data: branch });
};

export const createBranch = async (req: Request, res: Response) => {
  const branch = await branchService.createBranch(req.body);
  res.status(201).json({ data: branch });
};

export const updateBranch = async (req: Request, res: Response) => {
  const branch = await branchService.updateBranch(req.params.id, req.body);
  res.json({ data: branch });
};

export const deleteBranch = async (req: Request, res: Response) => {
  await branchService.removeBranch(req.params.id);
  res.status(204).send();
};

export const setBranchStatus = async (req: Request, res: Response) => {
  const branch = await branchService.setBranchActive(req.params.id, req.body.isActive);
  res.json({ data: branch });
};

export const restoreBranch = async (req: Request, res: Response) => {
  const branch = await branchService.restoreBranch(req.params.id);
  res.json({ data: branch });
};
