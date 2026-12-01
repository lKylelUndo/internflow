import { Prisma } from '@/generated/prisma/client';
import { createDepartmentWithAudit } from '@/repositories/academic.repository';
import type { AdminDepartmentData, CreateAdminDepartmentInput } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';
import { getUniqueConstraintFields } from '@/utils/prisma-error';

export const createAdminDepartmentService = {
  execute: async (
    input: CreateAdminDepartmentInput,
    actorId: string,
  ): Promise<ServiceResponse<AdminDepartmentData>> => {
    // validateSchema parses but does not replace req.body, so normalize here.
    const code = input.code.trim().toUpperCase();
    const name = input.name.trim();

    if (!code || !name) {
      return { status: 'error', code: 400, message: 'Code and name are required' };
    }

    try {
      const department = await createDepartmentWithAudit({ code, name }, actorId);

      return {
        status: 'success',
        code: 201,
        message: 'Department created successfully',
        data: { department },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const fields = getUniqueConstraintFields(error);
        if (fields.includes('code')) {
          return {
            status: 'error',
            code: 409,
            message: 'A department with this code already exists',
            path: 'code',
          };
        }
        if (fields.includes('name')) {
          return {
            status: 'error',
            code: 409,
            message: 'A department with this name already exists',
            path: 'name',
          };
        }
        return {
          status: 'error',
          code: 409,
          message: 'A department with this code or name already exists',
        };
      }

      console.error('createAdminDepartmentService', error);
      return { status: 'error', code: 500, message: 'Failed to create department' };
    }
  },
};
