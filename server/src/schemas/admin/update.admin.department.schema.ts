import { z } from 'zod';

const codeSchema = z
  .string()
  .trim()
  .min(2, 'Code must be at least 2 characters')
  .max(20, 'Code must be at most 20 characters')
  .regex(/^[A-Za-z0-9-]+$/, 'Code may only contain letters, numbers, and hyphens');

export const updateAdminDepartmentSchema = z.object({
  body: z
    .object({
      code: codeSchema.optional(),
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Name must be at most 120 characters').optional(),
    })
    .refine((body) => body.code !== undefined || body.name !== undefined, {
      message: 'At least one of code or name is required',
    }),
});
