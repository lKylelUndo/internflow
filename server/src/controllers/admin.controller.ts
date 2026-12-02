import type { Request, Response } from 'express';
import type { AccountStatus } from '@/generated/prisma/client';
import {
  adminStatsService,
  createAdminDepartmentService,
  createAdminProgramService,
  deleteAdminDepartmentService,
  deleteAdminProgramService,
  listAdminCompaniesService,
  listAdminDepartmentsService,
  listAdminDeploymentsService,
  listAdminSupervisorsService,
  listDeansService,
  suspendDeanService,
  updateAdminDepartmentService,
  updateAdminProgramService,
  verifyDeanService,
} from '@/services/admin';
import type {
  AdminCompanyFilters,
  AdminDepartmentIdParams,
  AdminDeploymentFilters,
  AdminProgramIdParams,
  AdminSupervisorFilters,
  CreateAdminDepartmentInput,
  CreateAdminProgramInput,
  ListAdminCompaniesQuery,
  ListAdminDeploymentsQuery,
  ListAdminSupervisorsQuery,
  UpdateAdminDepartmentInput,
  UpdateAdminProgramInput,
} from '@/types/admin';

class AdminController {
  public getStats = async (_req: Request, res: Response) => {
    const response = await adminStatsService.execute();
    return res.status(response.code).json(response);
  };

  public listDeans = async (req: Request, res: Response) => {
    const status = req.query.status as AccountStatus | undefined;
    const response = await listDeansService.execute(status);
    return res.status(response.code).json(response);
  };

  public listCompanies = async (req: Request, res: Response) => {
    const query = req.query as ListAdminCompaniesQuery;
    const filters: AdminCompanyFilters = {
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive === 'true' } : {}),
      ...(query.search ? { search: query.search.trim() } : {}),
    };

    const response = await listAdminCompaniesService.execute(filters);
    return res.status(response.code).json(response);
  };

  public listSupervisors = async (req: Request, res: Response) => {
    const query = req.query as ListAdminSupervisorsQuery;
    const status = query.status as AccountStatus | undefined;
    const filters: AdminSupervisorFilters = {
      ...(status ? { status } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.search ? { search: query.search.trim() } : {}),
    };

    const response = await listAdminSupervisorsService.execute(filters);
    return res.status(response.code).json(response);
  };

  public listDeployments = async (req: Request, res: Response) => {
    const query = req.query as ListAdminDeploymentsQuery;
    const filters: AdminDeploymentFilters = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.search ? { search: query.search.trim() } : {}),
    };

    const response = await listAdminDeploymentsService.execute(filters);
    return res.status(response.code).json(response);
  };

  public listDepartments = async (_req: Request, res: Response) => {
    const response = await listAdminDepartmentsService.execute();
    return res.status(response.code).json(response);
  };

  public createDepartment = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const input = req.body as CreateAdminDepartmentInput;
    const response = await createAdminDepartmentService.execute(input, req.user.userId);
    return res.status(response.code).json(response);
  };

  public updateDepartment = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const { departmentId } = req.params as AdminDepartmentIdParams;
    const input = req.body as UpdateAdminDepartmentInput;
    const response = await updateAdminDepartmentService.execute(departmentId, input, req.user.userId);
    return res.status(response.code).json(response);
  };

  public deleteDepartment = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const { departmentId } = req.params as AdminDepartmentIdParams;
    const response = await deleteAdminDepartmentService.execute(departmentId, req.user.userId);
    return res.status(response.code).json(response);
  };

  public createProgram = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const input = req.body as CreateAdminProgramInput;
    const response = await createAdminProgramService.execute(input, req.user.userId);
    return res.status(response.code).json(response);
  };

  public updateProgram = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const { programId } = req.params as AdminProgramIdParams;
    const input = req.body as UpdateAdminProgramInput;
    const response = await updateAdminProgramService.execute(programId, input, req.user.userId);
    return res.status(response.code).json(response);
  };

  public deleteProgram = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const { programId } = req.params as AdminProgramIdParams;
    const response = await deleteAdminProgramService.execute(programId, req.user.userId);
    return res.status(response.code).json(response);
  };

  public verifyDean = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const response = await verifyDeanService.execute(req.params.userId as string, req.user.userId);
    return res.status(response.code).json(response);
  };

  public suspendDean = async (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', code: 401, message: 'Authentication required' });
    }

    const response = await suspendDeanService.execute(req.params.userId as string, req.user.userId);
    return res.status(response.code).json(response);
  };
}

export const adminController = new AdminController();
export default adminController;
