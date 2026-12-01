import { z } from 'zod';

export const adminProgramIdSchema = z.object({
  params: z.object({
    programId: z.uuid(),
  }),
});
