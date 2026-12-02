import { z } from "zod"

import { axiosInstance } from "@/lib/axios"
import { deploymentStatusSchema } from "@/services/deployment.service"

export const reportStatusSchema = z.enum(["PENDING", "REVIEWED", "REVISION_REQUESTED", "APPROVED"])

export type ReportStatus = z.infer<typeof reportStatusSchema>

export const reportStudentSchema = z.object({
  id: z.string(),
  studentNumber: z.string(),
  user: z.object({
    firstName: z.string(),
    lastName: z.string(),
  }),
})

export const reportDeploymentSchema = z.object({
  id: z.string(),
  status: deploymentStatusSchema,
  supervisorId: z.string(),
  departmentId: z.string(),
  studentProfile: reportStudentSchema,
  company: z.object({ id: z.string(), name: z.string() }),
  internship: z.object({ id: z.string(), title: z.string() }),
})

export const reportSchema = z.object({
  id: z.string(),
  deploymentId: z.string(),
  weekStart: z.string(),
  weekEnd: z.string(),
  activities: z.string(),
  status: reportStatusSchema,
  submittedAt: z.string(),
  reviewedById: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  feedback: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deployment: reportDeploymentSchema,
})

export type Report = z.infer<typeof reportSchema>

/** Body accepted by POST /api/reports/v1. Week dates are ISO date strings. */
export const createReportInputSchema = z.object({
  deploymentId: z.string().uuid("Select a valid deployment."),
  weekStart: z.string().min(1, "Week start is required."),
  weekEnd: z.string().min(1, "Week end is required."),
  activities: z.string().trim().min(10, "Describe at least 10 characters of activities.").max(5000, "Activities cannot exceed 5000 characters."),
})

export type CreateReportInput = z.infer<typeof createReportInputSchema>

/** Body accepted by PATCH /api/reports/v1/:reportId. Editing resubmits as PENDING. */
export const updateReportInputSchema = z.object({
  weekStart: z.string().min(1, "Week start is required.").optional(),
  weekEnd: z.string().min(1, "Week end is required.").optional(),
  activities: z.string().trim().min(10, "Describe at least 10 characters of activities.").max(5000, "Activities cannot exceed 5000 characters.").optional(),
}).refine((input) => Object.keys(input).length > 0, {
  message: "Update at least one field.",
})

export type UpdateReportInput = z.infer<typeof updateReportInputSchema>

export const reviewReportInputSchema = z.object({
  status: z.enum(["REVIEWED", "REVISION_REQUESTED", "APPROVED"]),
  feedback: z.string().trim().min(3, "Enter feedback of at least 3 characters.").max(1000, "Feedback cannot exceed 1000 characters.").optional(),
}).refine((input) => input.status !== "REVISION_REQUESTED" || input.feedback !== undefined, {
  message: "Feedback is required when requesting a revision.",
  path: ["feedback"],
})

export type ReviewReportInput = z.infer<typeof reviewReportInputSchema>

export interface ReportEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/** Weekly report calls; every method returns the backend envelope. */
export const reportService = {
  list: async (params?: { deploymentId?: string; status?: ReportStatus }) => {
    const response = await axiosInstance.get<ReportEnvelope<{ reports: Report[] }>>(
      "/api/reports/v1",
      { params },
    )
    return response.data
  },

  create: async (input: CreateReportInput) => {
    const response = await axiosInstance.post<ReportEnvelope<{ report: Report }>>(
      "/api/reports/v1",
      input,
    )
    return response.data
  },

  update: async (reportId: string, input: UpdateReportInput) => {
    const response = await axiosInstance.patch<ReportEnvelope<{ report: Report }>>(
      `/api/reports/v1/${reportId}`,
      input,
    )
    return response.data
  },

  get: async (reportId: string) => {
    const response = await axiosInstance.get<ReportEnvelope<{ report: Report }>>(
      `/api/reports/v1/${reportId}`,
    )
    return response.data
  },

  review: async (reportId: string, input: ReviewReportInput) => {
    const response = await axiosInstance.patch<ReportEnvelope<{ report: Report }>>(
      `/api/reports/v1/${reportId}/review`,
      input,
    )
    return response.data
  },
}
