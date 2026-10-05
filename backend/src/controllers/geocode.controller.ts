import { Request, Response } from 'express';
import { reverseGeocode, searchAddress } from '../services/geocode.service';

export const search = async (req: Request, res: Response) => {
  const q = String(req.query.q ?? '');
  const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 10);
  const results = await searchAddress(q, limit);
  res.json({ data: results });
};

export const reverse = async (req: Request, res: Response) => {
  const result = await reverseGeocode(Number(req.query.lat), Number(req.query.lon));
  res.json({ data: result });
};
