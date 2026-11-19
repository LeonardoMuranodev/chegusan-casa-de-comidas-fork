import { z } from 'zod';
import { periodQueryFragment } from './period.schema';

const branchIdField = z
  .string()
  .uuid('El branchId debe ser un uuid válido.')
  .optional();

/** GET /admin/reports/customers/overview — métricas generales de clientes. */
export const customersOverviewQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: branchIdField,
});

/** GET /admin/reports/customers/top — ranking histórico de clientes. */
export const topCustomersQuerySchema = z.object({
  branchId: branchIdField,
  limit: z.coerce
    .number()
    .int()
    .refine((value) => value === 10 || value === 20, {
      message: 'El límite debe ser 10 o 20.',
    })
    .default(10),
});

/** GET /admin/reports/customers/activity — días y horarios de compra. */
export const customersActivityQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: branchIdField,
});

/** GET /admin/reports/customers/preferences — productos y categorías. */
export const customersPreferencesQuerySchema = z.object({
  ...periodQueryFragment,
  branchId: branchIdField,
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

/** GET /admin/reports/customers/inactive — clientes inactivos. */
export const inactiveCustomersQuerySchema = z.object({
  branchId: branchIdField,
  days: z.coerce.number().int().min(1).max(365).default(15),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CustomersOverviewQuery = z.infer<typeof customersOverviewQuerySchema>;
export type TopCustomersQuery = z.infer<typeof topCustomersQuerySchema>;
export type CustomersActivityQuery = z.infer<typeof customersActivityQuerySchema>;
export type CustomersPreferencesQuery = z.infer<typeof customersPreferencesQuerySchema>;
export type InactiveCustomersQuery = z.infer<typeof inactiveCustomersQuerySchema>;
