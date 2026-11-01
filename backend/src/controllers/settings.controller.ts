import { Request, Response } from 'express';
import * as settingsService from '../services/settings.service';
import { getBirthdayBenefitStatus } from '../services/order.service';
import { UpdateSettingsInput } from '../schemas/settings.schema';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getPublicSettings = async (_req: Request, res: Response) => {
  const data = await settingsService.getPublicSettings();
  res.json({ data });
};

export const getBirthdayStatus = async (req: AuthRequest, res: Response) => {
  const data = await getBirthdayBenefitStatus(req.user?.id);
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
