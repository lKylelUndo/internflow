import { z } from 'zod';

export const adminDepartmentIdSchema = z.object({
  params: z.object({
    departmentId: z.uuid(),
  }),
});
