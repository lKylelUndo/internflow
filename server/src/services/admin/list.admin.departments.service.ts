import { findAllDepartmentsWithDetails } from '@/repositories/academic.repository';
import type { AdminDepartmentsData } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const listAdminDepartmentsService = {
  execute: async (): Promise<ServiceResponse<AdminDepartmentsData>> => {
    try {
      const departments = await findAllDepartmentsWithDetails();

      return {
        status: 'success',
        code: 200,
        message: 'Departments retrieved successfully',
        data: { departments },
      };
    } catch (error) {
      console.error('listAdminDepartmentsService', error);
      return { status: 'error', code: 500, message: 'Failed to retrieve departments' };
    }
  },
};
