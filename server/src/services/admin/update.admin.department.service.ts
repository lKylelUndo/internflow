import { Prisma } from '@/generated/prisma/client';
import {
  findDepartmentWithDetails,
  updateDepartmentWithAudit,
} from '@/repositories/academic.repository';
import type { AdminDepartmentData, UpdateAdminDepartmentInput } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';
import { getUniqueConstraintFields } from '@/utils/prisma-error';

export const updateAdminDepartmentService = {
  execute: async (
    departmentId: string,
    input: UpdateAdminDepartmentInput,
    actorId: string,
  ): Promise<ServiceResponse<AdminDepartmentData>> => {
    try {
      const existing = await findDepartmentWithDetails(departmentId);
      if (!existing) {
        return { status: 'error', code: 404, message: 'Department not found' };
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

      const department = await updateDepartmentWithAudit(departmentId, fields, actorId);

      return {
        status: 'success',
        code: 200,
        message: 'Department updated successfully',
        data: { department },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          return { status: 'error', code: 404, message: 'Department not found' };
        }
        if (error.code === 'P2002') {
          const uniqueFields = getUniqueConstraintFields(error);
          if (uniqueFields.includes('code')) {
            return {
              status: 'error',
              code: 409,
              message: 'A department with this code already exists',
              path: 'code',
            };
          }
          if (uniqueFields.includes('name')) {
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
      }

      console.error('updateAdminDepartmentService', error);
      return { status: 'error', code: 500, message: 'Failed to update department' };
    }
  },
};
