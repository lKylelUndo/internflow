import { z } from "zod"

import { axiosInstance } from "@/lib/axios"
import { deploymentStatusSchema } from "@/services/deployment.service"

export const departmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const deanProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  departmentId: z.string(),
  position: z.string().nullable(),
  department: departmentSchema,
})

export const accountStatusSchema = z.enum([
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
])

export type AccountStatus = z.infer<typeof accountStatusSchema>

export const safeDeanSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  lastName: z.string(),
  contactNumber: z.string().nullable(),
  role: z.string(),
  accountStatus: accountStatusSchema,
  verifiedAt: z.string().nullable(),
  verifiedById: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deanProfile: deanProfileSchema.nullable(),
})

export type SafeDean = z.infer<typeof safeDeanSchema>

/** A company partner as returned by the cross-college admin directory. */
export const adminCompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  departmentId: z.string(),
  address: z.string(),
  contactEmail: z.string().nullish(),
  contactNumber: z.string().nullish(),
  website: z.string().nullish(),
  description: z.string().nullish(),
  logoUrl: z.string().nullish(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  department: departmentSchema,
  _count: z.object({
    supervisors: z.number(),
    internships: z.number(),
  }),
})

export type AdminCompany = z.infer<typeof adminCompanySchema>

/** A company supervisor as returned by the cross-college admin directory. */
export const adminSupervisorSchema = z.object({
  id: z.string(),
  userId: z.string(),
  companyId: z.string(),
  position: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string(),
    middleName: z.string().nullish(),
    lastName: z.string(),
    contactNumber: z.string().nullish(),
    role: z.string(),
    accountStatus: accountStatusSchema,
    verifiedAt: z.string().nullish(),
    verifiedById: z.string().nullish(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
  company: adminCompanySchema.omit({ _count: true }),
})

export type AdminSupervisor = z.infer<typeof adminSupervisorSchema>

const adminDeploymentUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  lastName: z.string(),
  contactNumber: z.string().nullable(),
  role: z.string(),
  accountStatus: accountStatusSchema,
  verifiedAt: z.string().nullable(),
  verifiedById: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const adminDeploymentReportCountsSchema = z.object({
  total: z.number(),
  pending: z.number(),
  reviewed: z.number(),
  revisionRequested: z.number(),
  approved: z.number(),
})

const adminDeploymentEvaluationCountsSchema = z.object({
  total: z.number(),
  pending: z.number(),
  submitted: z.number(),
  reviewed: z.number(),
})

/** A cross-college placement row returned by the admin deployment oversight API. */
export const adminDeploymentSchema = z.object({
  id: z.string(),
  applicationId: z.string(),
  studentProfileId: z.string(),
  companyId: z.string(),
  internshipId: z.string(),
  supervisorId: z.string(),
  departmentId: z.string(),
  deployedById: z.string().nullable(),
  status: deploymentStatusSchema,
  startDate: z.string(),
  endDate: z.string().nullable(),
  requiredHours: z.number(),
  completedHours: z.number(),
  acceptedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  cancelledReason: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  studentProfile: z.object({
    id: z.string(),
    studentNumber: z.string(),
    yearLevel: z.number(),
    departmentId: z.string(),
    programId: z.string(),
    eligibilityStatus: z.string(),
    user: adminDeploymentUserSchema,
    program: z.object({
      id: z.string(),
      name: z.string(),
      code: z.string(),
    }),
  }),
  company: z.object({
    id: z.string(),
    name: z.string(),
    departmentId: z.string(),
    isActive: z.boolean(),
  }),
  internship: z.object({
    id: z.string(),
    title: z.string(),
  }),
  supervisor: z.object({
    id: z.string(),
    position: z.string().nullable(),
    user: adminDeploymentUserSchema,
  }),
  department: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
  }),
  reportCounts: adminDeploymentReportCountsSchema,
  evaluationCounts: adminDeploymentEvaluationCountsSchema,
})

export type AdminDeployment = z.infer<typeof adminDeploymentSchema>

export const adminDeploymentSummarySchema = z.object({
  total: z.number(),
  pendingAcceptance: z.number(),
  active: z.number(),
  completed: z.number(),
  cancelled: z.number(),
  reports: adminDeploymentReportCountsSchema,
  evaluations: adminDeploymentEvaluationCountsSchema,
})

export type AdminDeploymentSummary = z.infer<typeof adminDeploymentSummarySchema>

export type AdminDeploymentFilters = {
  status?: z.infer<typeof deploymentStatusSchema>
  departmentId?: string
  companyId?: string
  search?: string
}

/** Live administrator overview counts returned by GET /api/admin/v1/stats. */
export const adminStatsSchema = z.object({
  accounts: z.object({
    deans: z.object({
      total: z.number(),
      pending: z.number(),
      active: z.number(),
      suspended: z.number(),
    }),
    supervisors: z.object({
      total: z.number(),
      pending: z.number(),
      active: z.number(),
      suspended: z.number(),
    }),
    students: z.object({
      total: z.number(),
      pendingEligibility: z.number(),
      eligible: z.number(),
      ineligible: z.number(),
    }),
  }),
  operations: z.object({
    companies: z.object({ total: z.number(), active: z.number() }),
    internships: z.object({ total: z.number(), open: z.number() }),
    applications: z.object({ total: z.number(), pending: z.number(), approved: z.number() }),
    deployments: z.object({
      total: z.number(),
      pendingAcceptance: z.number(),
      active: z.number(),
      completed: z.number(),
    }),
  }),
  monitoring: z.object({
    reports: z.object({ pending: z.number(), revisionRequested: z.number(), approved: z.number() }),
    evaluations: z.object({ pending: z.number(), submitted: z.number(), reviewed: z.number() }),
  }),
})

export type AdminStats = z.infer<typeof adminStatsSchema>

/** A program as returned by the cross-college admin academic structure. */
export const adminProgramSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  departmentId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  _count: z.object({
    studentProfiles: z.number(),
    ojtRequirements: z.number(),
  }),
})

export type AdminProgram = z.infer<typeof adminProgramSchema>

/** A department with its programs and live dependency counts. */
export const adminDepartmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  programs: z.array(adminProgramSchema),
  _count: z.object({
    deanProfiles: z.number(),
    studentProfiles: z.number(),
    companies: z.number(),
    deployments: z.number(),
    ojtRequirements: z.number(),
    programs: z.number(),
  }),
})

export type AdminDepartment = z.infer<typeof adminDepartmentSchema>

export interface AdminEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/**
 * Admin dean administration calls. Every method returns response.data — the
 * backend envelope — so callers own message handling and error toasts.
 */
export const adminService = {
  /** Full academic structure with programs and dependency counts. */
  listAcademicStructure: async () => {
    const response = await axiosInstance.get<AdminEnvelope<{ departments: AdminDepartment[] }>>(
      "/api/admin/v1/departments",
    )
    return response.data
  },

  createDepartment: async (payload: { code: string; name: string }) => {
    const response = await axiosInstance.post<AdminEnvelope<{ department: AdminDepartment }>>(
      "/api/admin/v1/departments",
      payload,
    )
    return response.data
  },

  updateDepartment: async (id: string, payload: { code?: string; name?: string }) => {
    const response = await axiosInstance.patch<AdminEnvelope<{ department: AdminDepartment }>>(
      `/api/admin/v1/departments/${id}`,
      payload,
    )
    return response.data
  },

  deleteDepartment: async (id: string) => {
    const response = await axiosInstance.delete<AdminEnvelope<{ department: { id: string; code: string; name: string } }>>(
      `/api/admin/v1/departments/${id}`,
    )
    return response.data
  },

  createProgram: async (payload: { departmentId: string; code: string; name: string }) => {
    const response = await axiosInstance.post<AdminEnvelope<{ program: AdminProgram }>>(
      "/api/admin/v1/programs",
      payload,
    )
    return response.data
  },

  updateProgram: async (id: string, payload: { code?: string; name?: string }) => {
    const response = await axiosInstance.patch<AdminEnvelope<{ program: AdminProgram }>>(
      `/api/admin/v1/programs/${id}`,
      payload,
    )
    return response.data
  },

  deleteProgram: async (id: string) => {
    const response = await axiosInstance.delete<AdminEnvelope<{ program: { id: string; code: string; name: string } }>>(
      `/api/admin/v1/programs/${id}`,
    )
    return response.data
  },

  getStats: async () => {
    const response = await axiosInstance.get<AdminEnvelope<{ stats: AdminStats }>>(
      "/api/admin/v1/stats",
    )
    return response.data
  },

  /** Cross-college company directory. Empty filters are never sent. */
  listCompanies: async (filters?: {
    departmentId?: string
    isActive?: boolean
    search?: string
  }) => {
    const params: Record<string, string> = {}
    if (filters?.departmentId) params.departmentId = filters.departmentId
    if (filters?.isActive !== undefined) params.isActive = String(filters.isActive)
    if (filters?.search?.trim()) params.search = filters.search.trim()

    const response = await axiosInstance.get<AdminEnvelope<{ companies: AdminCompany[] }>>(
      "/api/admin/v1/companies",
      { params },
    )
    return response.data
  },

  /** Cross-college supervisor directory. Empty filters are never sent. */
  listSupervisors: async (filters?: {
    status?: AccountStatus
    departmentId?: string
    companyId?: string
    search?: string
  }) => {
    const params: Record<string, string> = {}
    if (filters?.status) params.status = filters.status
    if (filters?.departmentId) params.departmentId = filters.departmentId
    if (filters?.companyId) params.companyId = filters.companyId
    if (filters?.search?.trim()) params.search = filters.search.trim()

    const response = await axiosInstance.get<AdminEnvelope<{ supervisors: AdminSupervisor[] }>>(
      "/api/admin/v1/supervisors",
      { params },
    )
    return response.data
  },

  /** Read-only cross-college deployment oversight. Empty filters are never sent. */
  listDeployments: async (filters?: AdminDeploymentFilters) => {
    const params: Record<string, string> = {}
    if (filters?.status) params.status = filters.status
    if (filters?.departmentId) params.departmentId = filters.departmentId
    if (filters?.companyId) params.companyId = filters.companyId
    if (filters?.search?.trim()) params.search = filters.search.trim()

    const response = await axiosInstance.get<
      AdminEnvelope<{ deployments: AdminDeployment[]; summary: AdminDeploymentSummary }>
    >("/api/admin/v1/deployments", { params })
    return response.data
  },

  listDeans: async (status: AccountStatus) => {
    const response = await axiosInstance.get<AdminEnvelope<{ deans: SafeDean[] }>>(
      "/api/admin/v1/deans",
      { params: { status } },
    )
    return response.data
  },

  verifyDean: async (userId: string) => {
    const response = await axiosInstance.patch<AdminEnvelope<{ user: SafeDean }>>(
      `/api/admin/v1/deans/${userId}/verify`,
    )
    return response.data
  },

  suspendDean: async (userId: string) => {
    const response = await axiosInstance.patch<AdminEnvelope<{ user: SafeDean }>>(
      `/api/admin/v1/deans/${userId}/suspend`,
    )
    return response.data
  },
}
