import { Prisma } from '@/generated/prisma/client';
import {
  findProgramById,
  updateProgramWithAudit,
} from '@/repositories/academic.repository';
import type { AdminProgramData, UpdateAdminProgramInput } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const updateAdminProgramService = {
  execute: async (
    programId: string,
    input: UpdateAdminProgramInput,
    actorId: string,
  ): Promise<ServiceResponse<AdminProgramData>> => {
    try {
      const existing = await findProgramById(programId);
      if (!existing) {
        return { status: 'error', code: 404, message: 'Program not found' };
      }

      const fields: { code?: string; name?: string } = {};
      if (input.code !== undefined) {
        const code = input.code.trim().toUpperCase();
        if (!code) {
          return { status: 'error', code: 400, message: 'Code cannot be empty' };
        }
        fields.code = code;
      }
      if (input.name !== undefined) {
        const name = input.name.trim();
        if (!name) {
          return { status: 'error', code: 400, message: 'Name cannot be empty' };
        }
        fields.name = name;
      }

      const program = await updateProgramWithAudit(programId, fields, actorId);

      return {
        status: 'success',
        code: 200,
        message: 'Program updated successfully',
        data: { program },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          return { status: 'error', code: 404, message: 'Program not found' };
        }
        if (error.code === 'P2002') {
          return {
            status: 'error',
            code: 409,
            message: 'A program with this code already exists in this department',
            path: 'code',
          };
        }
      }

      console.error('updateAdminProgramService', error);
      return { status: 'error', code: 500, message: 'Failed to update program' };
    }
  },
};
