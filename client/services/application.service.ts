import { z } from "zod"

import { axiosInstance } from "@/lib/axios"

export const applicationStatusSchema = z.enum([
  "PENDING",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
])

export type ApplicationStatus = z.infer<typeof applicationStatusSchema>

export const applicationStudentSchema = z.object({
  id: z.string(),
  studentNumber: z.string(),
  yearLevel: z.number(),
  departmentId: z.string(),
  programId: z.string(),
  user: z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
  }),
})

export const applicationSchema = z.object({
  id: z.string(),
  status: applicationStatusSchema,
  internshipId: z.string(),
  studentProfileId: z.string(),
  coverLetter: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  reviewedById: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  internship: z.object({
    id: z.string(),
    title: z.string(),
    company: z.object({
      id: z.string(),
      name: z.string(),
      departmentId: z.string(),
    }),
  }),
  studentProfile: applicationStudentSchema,
})

export type Application = z.infer<typeof applicationSchema>

export const createApplicationInputSchema = z.object({
  internshipId: z.string().uuid("Select a valid internship."),
  coverLetter: z.string().max(2000, "Cover letter must be 2000 characters or fewer.").optional(),
})

export type CreateApplicationInput = z.infer<typeof createApplicationInputSchema>

export const reviewApplicationInputSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  rejectionReason: z.string().trim().min(3, "Enter a reason of at least 3 characters.").max(500, "Reason cannot exceed 500 characters.").optional(),
}).refine((input) => input.status !== "REJECTED" || input.rejectionReason !== undefined, {
  message: "A rejection reason is required when rejecting an application.",
  path: ["rejectionReason"],
})

export type ReviewApplicationInput = z.infer<typeof reviewApplicationInputSchema>

/** Backend allows withdrawal only while the application is still pending. */
export const WITHDRAWABLE_STATUS: ApplicationStatus = "PENDING"

export function canWithdrawApplication(status: ApplicationStatus): boolean {
  return status === WITHDRAWABLE_STATUS
}

export interface ApplicationEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/** Minimal read-only application calls used by the dean deployment screen. */
export const applicationService = {
  listApproved: async () => {
    const response = await axiosInstance.get<ApplicationEnvelope<{ applications: Application[] }>>(
      "/api/applications/v1",
      { params: { status: "APPROVED" } },
    )
    return response.data
  },

  get: async (applicationId: string) => {
    const response = await axiosInstance.get<ApplicationEnvelope<{ application: Application }>>(
      `/api/applications/v1/${applicationId}`,
    )
    return response.data
  },

  list: async (params?: { status?: ApplicationStatus }) => {
    const response = await axiosInstance.get<ApplicationEnvelope<{ applications: Application[] }>>(
      "/api/applications/v1",
      { params },
    )
    return response.data
  },

  create: async (data: CreateApplicationInput) => {
    const response = await axiosInstance.post<ApplicationEnvelope<{ application: Application }>>(
      "/api/applications/v1",
      data,
    )
    return response.data
  },

  withdraw: async (applicationId: string) => {
    const response = await axiosInstance.patch<ApplicationEnvelope<{ application: Application }>>(
      `/api/applications/v1/${applicationId}/withdraw`,
    )
    return response.data
  },

  review: async (applicationId: string, input: ReviewApplicationInput) => {
    const response = await axiosInstance.patch<ApplicationEnvelope<{ application: Application }>>(
      `/api/applications/v1/${applicationId}/review`,
      input,
    )
    return response.data
  },
}
