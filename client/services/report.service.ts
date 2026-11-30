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

/** Supervisor-side weekly report calls; every method returns the envelope. */
export const reportService = {
  list: async (params?: { deploymentId?: string; status?: ReportStatus }) => {
    const response = await axiosInstance.get<ReportEnvelope<{ reports: Report[] }>>(
      "/api/reports/v1",
      { params },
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
