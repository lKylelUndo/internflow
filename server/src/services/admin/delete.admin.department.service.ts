import { Prisma } from '@/generated/prisma/client';
import {
  countDepartmentDependencies,
  deleteDepartmentWithAudit,
  findDepartmentById,
} from '@/repositories/academic.repository';
import type { DeletedAdminDepartmentData } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const deleteAdminDepartmentService = {
  execute: async (
    departmentId: string,
    actorId: string,
  ): Promise<ServiceResponse<DeletedAdminDepartmentData>> => {
    try {
      const [department, dependencies] = await Promise.all([
        findDepartmentById(departmentId),
        countDepartmentDependencies(departmentId),
      ]);
      if (!department || !dependencies) {
        return { status: 'error', code: 404, message: 'Department not found' };
      }

      const counts = dependencies._count;
      const blockers: string[] = [];
      if (counts.programs > 0) blockers.push(`${counts.programs} program(s)`);
      if (counts.deanProfiles > 0) blockers.push(`${counts.deanProfiles} dean profile(s)`);
      if (counts.studentProfiles > 0) blockers.push(`${counts.studentProfiles} student profile(s)`);
      if (counts.companies > 0) blockers.push(`${counts.companies} companies`);
      if (counts.deployments > 0) blockers.push(`${counts.deployments} deployments`);
      if (counts.ojtRequirements > 0) blockers.push(`${counts.ojtRequirements} OJT requirement(s)`);

      if (blockers.length > 0) {
        return {
          status: 'error',
          code: 409,
          message: `Department cannot be deleted because it still has: ${blockers.join(', ')}`,
        };
      }

      const deleted = await deleteDepartmentWithAudit(department, actorId);

      return {
        status: 'success',
        code: 200,
        message: 'Department deleted successfully',
        data: {
          department: { id: deleted.id, code: deleted.code, name: deleted.name },
        },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          return { status: 'error', code: 404, message: 'Department not found' };
        }
        // FK failures can still occur if a dependency appears after the precheck.
        if (error.code === 'P2003' || error.code === 'P2014') {
          return {
            status: 'error',
            code: 409,
            message: 'Department could not be deleted because it is still referenced by other records',
          };
        }
      }

      console.error('deleteAdminDepartmentService', error);
      return { status: 'error', code: 500, message: 'Failed to delete department' };
    }
  },
};
