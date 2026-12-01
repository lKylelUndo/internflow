import { z } from 'zod';

export const listAdminCompaniesSchema = z.object({
  query: z.object({
    departmentId: z.uuid().optional(),
    isActive: z.enum(['true', 'false']).optional(),
    search: z.string().trim().min(1).max(100).optional(),
  }),
});
