import { z } from 'zod';

export const listAdminSupervisorsSchema = z.object({
  query: z.object({
    status: z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED']).optional(),
    departmentId: z.uuid().optional(),
    companyId: z.uuid().optional(),
    search: z.string().trim().min(1).max(100).optional(),
  }),
});
