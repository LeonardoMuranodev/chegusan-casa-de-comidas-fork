import { Request, Response } from 'express';
import {
  getCustomersOverview,
  getTopCustomers,
  getCustomersActivity,
  getCustomersPreferences,
  getInactiveCustomers,
} from '../../services/reports/customers.reports';
import type {
  CustomersOverviewQuery,
  TopCustomersQuery,
  CustomersActivityQuery,
  CustomersPreferencesQuery,
  InactiveCustomersQuery,
} from '../../schemas/reports/customers.schema';

export const getCustomersOverviewController = async (
  req: Request,
  res: Response,
) => {
  const result = await getCustomersOverview(
    req.query as unknown as CustomersOverviewQuery,
  );
  res.json(result);
};

export const getTopCustomersController = async (
  req: Request,
  res: Response,
) => {
  const result = await getTopCustomers(
    req.query as unknown as TopCustomersQuery,
  );
  res.json(result);
};

export const getCustomersActivityController = async (
  req: Request,
  res: Response,
) => {
  const result = await getCustomersActivity(
    req.query as unknown as CustomersActivityQuery,
  );
  res.json(result);
};

export const getCustomersPreferencesController = async (
  req: Request,
  res: Response,
) => {
  const result = await getCustomersPreferences(
    req.query as unknown as CustomersPreferencesQuery,
  );
  res.json(result);
};

export const getInactiveCustomersController = async (
  req: Request,
  res: Response,
) => {
  const result = await getInactiveCustomers(
    req.query as unknown as InactiveCustomersQuery,
  );
  res.json(result);
};
