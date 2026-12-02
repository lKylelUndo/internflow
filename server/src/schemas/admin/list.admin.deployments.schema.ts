import { z } from 'zod';

export const listAdminDeploymentsSchema = z.object({
  query: z.object({
    status: z
      .enum(['PENDING_ACCEPTANCE', 'DEPLOYED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
      .optional(),
    departmentId: z.uuid().optional(),
    companyId: z.uuid().optional(),
    search: z.string().trim().min(1).max(100).optional(),
  }),
});
