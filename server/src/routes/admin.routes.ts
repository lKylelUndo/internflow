import { Router } from 'express';
import { RoleType } from '@/generated/prisma/client';
import adminController from '@/controllers/admin.controller';
import { authMiddleware } from '@/middlewares/auth-middleware';
import { permittedRole } from '@/middlewares/rbac-middleware';
import { validateSchema } from '@/middlewares/validate-schema';
import {
  adminDepartmentIdSchema,
  adminProgramIdSchema,
  createAdminDepartmentSchema,
  createAdminProgramSchema,
  deanUserIdSchema,
  listAdminCompaniesSchema,
  listAdminDeploymentsSchema,
  listAdminSupervisorsSchema,
  listDeansSchema,
  updateAdminDepartmentSchema,
  updateAdminProgramSchema,
} from '@/schemas/admin';

const adminRoutes = Router();
const adminOnly = permittedRole([RoleType.ADMIN]);

adminRoutes.get(
  '/stats',
  authMiddleware.execute,
  adminOnly,
  adminController.getStats,
);
adminRoutes.get(
  '/deans',
  authMiddleware.execute,
  adminOnly,
  validateSchema(listDeansSchema),
  adminController.listDeans,
);
adminRoutes.patch(
  '/deans/:userId/verify',
  authMiddleware.execute,
  adminOnly,
  validateSchema(deanUserIdSchema),
  adminController.verifyDean,
);
adminRoutes.patch(
  '/deans/:userId/suspend',
  authMiddleware.execute,
  adminOnly,
  validateSchema(deanUserIdSchema),
  adminController.suspendDean,
);
adminRoutes.get(
  '/companies',
  authMiddleware.execute,
  adminOnly,
  validateSchema(listAdminCompaniesSchema),
  adminController.listCompanies,
);
adminRoutes.get(
  '/supervisors',
  authMiddleware.execute,
  adminOnly,
  validateSchema(listAdminSupervisorsSchema),
  adminController.listSupervisors,
);
adminRoutes.get(
  '/deployments',
  authMiddleware.execute,
  adminOnly,
  validateSchema(listAdminDeploymentsSchema),
  adminController.listDeployments,
);

adminRoutes.get(
  '/departments',
  authMiddleware.execute,
  adminOnly,
  adminController.listDepartments,
);
adminRoutes.post(
  '/departments',
  authMiddleware.execute,
  adminOnly,
  validateSchema(createAdminDepartmentSchema),
  adminController.createDepartment,
);
adminRoutes.patch(
  '/departments/:departmentId',
  authMiddleware.execute,
  adminOnly,
  validateSchema(updateAdminDepartmentSchema),
  validateSchema(adminDepartmentIdSchema),
  adminController.updateDepartment,
);
adminRoutes.delete(
  '/departments/:departmentId',
  authMiddleware.execute,
  adminOnly,
  validateSchema(adminDepartmentIdSchema),
  adminController.deleteDepartment,
);
adminRoutes.post(
  '/programs',
  authMiddleware.execute,
  adminOnly,
  validateSchema(createAdminProgramSchema),
  adminController.createProgram,
);
adminRoutes.patch(
  '/programs/:programId',
  authMiddleware.execute,
  adminOnly,
  validateSchema(updateAdminProgramSchema),
  validateSchema(adminProgramIdSchema),
  adminController.updateProgram,
);
adminRoutes.delete(
  '/programs/:programId',
  authMiddleware.execute,
  adminOnly,
  validateSchema(adminProgramIdSchema),
  adminController.deleteProgram,
);

export default adminRoutes;
