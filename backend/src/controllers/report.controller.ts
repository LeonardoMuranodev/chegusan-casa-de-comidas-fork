import { Request, Response } from 'express';
import { ReportQuery } from '../schemas/report.schema';
import * as reportService from '../services/report.service';

export const getBestSellingProducts = async (req: Request, res: Response) => {
  const query = req.query as unknown as ReportQuery;
  const result = await reportService.getBestSellingProducts(query);
  res.json(result);
};

export const getLeastSellingProducts = async (req: Request, res: Response) => {
  const query = req.query as unknown as ReportQuery;
  const result = await reportService.getLeastSellingProducts(query);
  res.json(result);
};