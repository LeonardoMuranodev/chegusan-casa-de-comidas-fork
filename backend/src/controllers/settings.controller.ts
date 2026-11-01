import { Request, Response } from 'express';
import * as settingsService from '../services/settings.service';
import { UpdateSettingsInput } from '../schemas/settings.schema';

export const getPublicSettings = async (_req: Request, res: Response) => {
  const data = await settingsService.getPublicSettings();
  res.json({ data });
};

export const getAdminSettings = async (_req: Request, res: Response) => {
  const data = await settingsService.getSettings();
  res.json({ data });
};

export const updateAdminSettings = async (req: Request, res: Response) => {
  const input = req.body as UpdateSettingsInput;
  const data = await settingsService.updateSettings(input);
  res.json({ data });
};
