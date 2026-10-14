import { Request, Response } from 'express';
import * as branchReports from '../../services/reports/branches.reports';
import type {
  AttendedOrdersQuery,
  ProductsByBranchQuery,
  SalesByBranchQuery,
} from '../../schemas/reports/branches.schema';

export const getSalesByBranch = async (req: Request, res: Response) => {
  const result = await branchReports.getSalesByBranch(req.query as unknown as SalesByBranchQuery);
  res.json(result);
};

export const getProductsByBranch = async (req: Request, res: Response) => {
  const result = await branchReports.getProductsByBranch(
    req.query as unknown as ProductsByBranchQuery,
  );
  res.json(result);
};

export const getAttendedOrders = async (req: Request, res: Response) => {
  const result = await branchReports.getAttendedOrders(
    req.query as unknown as AttendedOrdersQuery,
  );
  res.json(result);
};
