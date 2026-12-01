import { Prisma } from '@/generated/prisma/client';
import {
  countProgramDependencies,
  deleteProgramWithAudit,
  findProgramById,
} from '@/repositories/academic.repository';
import type { DeletedAdminProgramData } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const deleteAdminProgramService = {
  execute: async (
    programId: string,
    actorId: string,
  ): Promise<ServiceResponse<DeletedAdminProgramData>> => {
    try {
      const [program, dependencies] = await Promise.all([
        findProgramById(programId),
        countProgramDependencies(programId),
      ]);
      if (!program || !dependencies) {
        return { status: 'error', code: 404, message: 'Program not found' };
      }

      const counts = dependencies._count;
      const blockers: string[] = [];
      if (counts.studentProfiles > 0) {
        blockers.push(`${counts.studentProfiles} student profile(s)`);
      }
      if (counts.ojtRequirements > 0) {
        blockers.push(`${counts.ojtRequirements} OJT requirement(s)`);
      }

      if (blockers.length > 0) {
        return {
          status: 'error',
          code: 409,
          message: `Program cannot be deleted because it still has: ${blockers.join(', ')}`,
        };
      }

      const deleted = await deleteProgramWithAudit(program, actorId);

      return {
        status: 'success',
        code: 200,
        message: 'Program deleted successfully',
        data: {
          program: { id: deleted.id, code: deleted.code, name: deleted.name },
        },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          return { status: 'error', code: 404, message: 'Program not found' };
        }
        if (error.code === 'P2003' || error.code === 'P2014') {
          return {
            status: 'error',
            code: 409,
            message: 'Program could not be deleted because it is still referenced by other records',
          };
        }
      }

      console.error('deleteAdminProgramService', error);
      return { status: 'error', code: 500, message: 'Failed to delete program' };
    }
  },
};
