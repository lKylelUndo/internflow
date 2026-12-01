import { findAllCompanies } from '@/repositories/company.repository';
import type { AdminCompanyFilters, ListAdminCompaniesData } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

export const listAdminCompaniesService = {
  execute: async (filters: AdminCompanyFilters): Promise<ServiceResponse<ListAdminCompaniesData>> => {
    try {
      const companies = await findAllCompanies(filters);

      return {
        status: 'success',
        code: 200,
        message: 'Companies retrieved successfully',
        data: { companies },
      };
    } catch (error) {
      console.error('listAdminCompaniesService', error);
      return { status: 'error', code: 500, message: 'Failed to retrieve companies' };
    }
  },
};
