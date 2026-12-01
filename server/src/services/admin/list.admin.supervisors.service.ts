import { findAllSupervisors } from '@/repositories/supervisor.repository';
import { sanitizeUser } from '@/utils/sanitize-user';
import type { AdminSupervisorFilters, ListAdminSupervisorsData } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const listAdminSupervisorsService = {
  execute: async (filters: AdminSupervisorFilters): Promise<ServiceResponse<ListAdminSupervisorsData>> => {
    try {
      const supervisors = await findAllSupervisors(filters);

      return {
        status: 'success',
        code: 200,
        message: 'Supervisors retrieved successfully',
        data: {
          supervisors: supervisors.map((supervisor) => ({
            ...supervisor,
            user: sanitizeUser(supervisor.user),
          })),
        },
      };
    } catch (error) {
      console.error('listAdminSupervisorsService', error);
      return { status: 'error', code: 500, message: 'Failed to retrieve supervisors' };
    }
  },
};
