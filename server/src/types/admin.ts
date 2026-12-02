import type { infer as ZodInfer } from 'zod';
import type {
  AccountStatus,
  Company,
  CompanySupervisor,
  DeanProfile,
  Department,
  Deployment,
  DeploymentStatus,
  Internship,
  Program,
  StudentProfile,
  User,
} from '@/generated/prisma/client';
import type {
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
import type { SafeUser } from '@/types/api';

export type ListDeansQuery = ZodInfer<typeof listDeansSchema>['query'];
export type DeanUserIdParams = ZodInfer<typeof deanUserIdSchema>['params'];
export type DeanWithDepartment = User & { deanProfile: (DeanProfile & { department: Department }) | null };
export type SafeDean = Omit<DeanWithDepartment, 'password'>;
export type ListDeansData = { deans: SafeDean[] };
export type DeanData = { user: SafeDean };

export type ListAdminCompaniesQuery = ZodInfer<typeof listAdminCompaniesSchema>['query'];
export type ListAdminSupervisorsQuery = ZodInfer<typeof listAdminSupervisorsSchema>['query'];
export type AdminCompanyFilters = {
  departmentId?: string;
  isActive?: boolean;
  search?: string;
};
export type AdminSupervisorFilters = {
  status?: AccountStatus;
  departmentId?: string;
  companyId?: string;
  search?: string;
};
export type AdminCompany = Company & {
  department: Department;
  _count: { supervisors: number; internships: number };
};
export type AdminSupervisor = CompanySupervisor & {
  user: SafeUser;
  company: Company & { department: Department };
};
export type ListAdminCompaniesData = { companies: AdminCompany[] };
export type ListAdminSupervisorsData = { supervisors: AdminSupervisor[] };

export type ListAdminDeploymentsQuery = ZodInfer<typeof listAdminDeploymentsSchema>['query'];
export type AdminDeploymentFilters = {
  status?: DeploymentStatus;
  departmentId?: string;
  companyId?: string;
  search?: string;
};
export type AdminDeploymentReportCounts = {
  total: number;
  pending: number;
  reviewed: number;
  revisionRequested: number;
  approved: number;
};
export type AdminDeploymentEvaluationCounts = {
  total: number;
  pending: number;
  submitted: number;
  reviewed: number;
};
export type AdminDeploymentSummary = {
  total: number;
  pendingAcceptance: number;
  active: number;
  completed: number;
  cancelled: number;
  reports: AdminDeploymentReportCounts;
  evaluations: AdminDeploymentEvaluationCounts;
};
export type AdminDeployment = Deployment & {
  studentProfile: StudentProfile & {
    user: SafeUser;
    program: Pick<Program, 'id' | 'name' | 'code'>;
  };
  company: Pick<Company, 'id' | 'name' | 'departmentId' | 'isActive'>;
  internship: Pick<Internship, 'id' | 'title'>;
  supervisor: Pick<CompanySupervisor, 'id' | 'position'> & { user: SafeUser };
  department: Department;
  reportCounts: AdminDeploymentReportCounts;
  evaluationCounts: AdminDeploymentEvaluationCounts;
};
export type ListAdminDeploymentsData = {
  deployments: AdminDeployment[];
  summary: AdminDeploymentSummary;
};

export type AdminProgram = Program & {
  _count: { studentProfiles: number; ojtRequirements: number };
};
export type AdminDepartment = Department & {
  programs: AdminProgram[];
  _count: {
    deanProfiles: number;
    studentProfiles: number;
    companies: number;
    deployments: number;
    ojtRequirements: number;
    programs: number;
  };
};
export type AdminDepartmentsData = { departments: AdminDepartment[] };
export type AdminDepartmentData = { department: AdminDepartment };
export type AdminProgramData = { program: AdminProgram };
export type AdminDepartmentIdentifier = Pick<Department, 'id' | 'code' | 'name'>;
export type AdminProgramIdentifier = Pick<Program, 'id' | 'code' | 'name'>;
export type DeletedAdminDepartmentData = { department: AdminDepartmentIdentifier };
export type DeletedAdminProgramData = { program: AdminProgramIdentifier };

export type CreateAdminDepartmentInput = ZodInfer<typeof createAdminDepartmentSchema>['body'];
export type UpdateAdminDepartmentInput = ZodInfer<typeof updateAdminDepartmentSchema>['body'];
export type AdminDepartmentIdParams = ZodInfer<typeof adminDepartmentIdSchema>['params'];
export type CreateAdminProgramInput = ZodInfer<typeof createAdminProgramSchema>['body'];
export type UpdateAdminProgramInput = ZodInfer<typeof updateAdminProgramSchema>['body'];
export type AdminProgramIdParams = ZodInfer<typeof adminProgramIdSchema>['params'];

export type AdminStatsData = {
  stats: {
    accounts: {
      deans: { total: number; pending: number; active: number; suspended: number };
      supervisors: { total: number; pending: number; active: number; suspended: number };
      students: { total: number; pendingEligibility: number; eligible: number; ineligible: number };
    };
    operations: {
      companies: { total: number; active: number };
      internships: { total: number; open: number };
      applications: { total: number; pending: number; approved: number };
      deployments: { total: number; pendingAcceptance: number; active: number; completed: number };
    };
    monitoring: {
      reports: { pending: number; revisionRequested: number; approved: number };
      evaluations: { pending: number; submitted: number; reviewed: number };
    };
  };
};
