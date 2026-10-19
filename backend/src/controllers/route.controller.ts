import { Request, Response } from 'express';
import * as routeService from '../services/route.service';

export const getPreview = async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const branchId = req.query.branchId ? String(req.query.branchId) : undefined;
  const preview = await routeService.getRoutePreview(lat, lon, branchId);
  res.json({ data: preview });
};
