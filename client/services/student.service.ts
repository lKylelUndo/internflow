import { z } from "zod"

import { axiosInstance } from "@/lib/axios"

export const eligibilityStatusSchema = z.enum(["PENDING", "ELIGIBLE", "INELIGIBLE"])

export type EligibilityStatus = z.infer<typeof eligibilityStatusSchema>

export const accountStatusSchema = z.enum([
  "PENDING_VERIFICATION",
  "ACTIVE",
  "SUSPENDED",
])

export type AccountStatus = z.infer<typeof accountStatusSchema>

export const studentUserSummarySchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  accountStatus: accountStatusSchema,
})

export const studentProgramSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
})

export const studentProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  studentNumber: z.string(),
  yearLevel: z.number(),
  departmentId: z.string(),
  programId: z.string(),
  eligibilityStatus: eligibilityStatusSchema,
  eligibilityVerifiedAt: z.string().nullable(),
  eligibilityVerifiedById: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  user: studentUserSummarySchema,
  program: studentProgramSchema,
})

export type StudentProfile = z.infer<typeof studentProfileSchema>

export interface StudentEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/**
 * Dean-side student eligibility calls. Every method returns response.data —
 * the backend envelope — so callers own messages and toasts.
 */
export const studentService = {
  list: async (status?: EligibilityStatus) => {
    const response = await axiosInstance.get<StudentEnvelope<{ students: StudentProfile[] }>>(
      "/api/students/v1",
      { params: status ? { eligibilityStatus: status } : undefined },
    )
    return response.data
  },

  get: async (userId: string) => {
    const response = await axiosInstance.get<StudentEnvelope<{ student: StudentProfile }>>(
      `/api/students/v1/${userId}`,
    )
    return response.data
  },

  updateEligibility: async (userId: string, eligibilityStatus: EligibilityStatus) => {
    const response = await axiosInstance.patch<StudentEnvelope<{ student: StudentProfile }>>(
      `/api/students/v1/${userId}/eligibility`,
      { eligibilityStatus },
    )
    return response.data
  },
}
