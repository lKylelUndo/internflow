import { Prisma } from '@/generated/prisma/client';
import {
  createProgramWithAudit,
  findDepartmentById,
} from '@/repositories/academic.repository';
import type { AdminProgramData, CreateAdminProgramInput } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const createAdminProgramService = {
  execute: async (
    input: CreateAdminProgramInput,
    actorId: string,
  ): Promise<ServiceResponse<AdminProgramData>> => {
    // validateSchema parses but does not replace req.body, so normalize here.
    const code = input.code.trim().toUpperCase();
    const name = input.name.trim();

    if (!code || !name) {
      return { status: 'error', code: 400, message: 'Code and name are required' };
    }

    try {
      const department = await findDepartmentById(input.departmentId);
      if (!department) {
        return { status: 'error', code: 404, message: 'Department not found' };
      }

      const program = await createProgramWithAudit(
        { departmentId: input.departmentId, code, name },
        actorId,
      );

      return {
        status: 'success',
        code: 201,
        message: 'Program created successfully',
        data: { program },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          return {
            status: 'error',
            code: 409,
            message: 'A program with this code already exists in this department',
            path: 'code',
          };
        }
        if (error.code === 'P2003') {
          return { status: 'error', code: 404, message: 'Department not found' };
        }
      }

      console.error('createAdminProgramService', error);
      return { status: 'error', code: 500, message: 'Failed to create program' };
    }
  },
};
