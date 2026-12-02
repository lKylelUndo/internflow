import { z } from "zod"

import { axiosInstance } from "@/lib/axios"
import { deploymentStatusSchema } from "@/services/deployment.service"

export const evaluationStatusSchema = z.enum(["PENDING", "SUBMITTED", "REVIEWED"])

export type EvaluationStatus = z.infer<typeof evaluationStatusSchema>

export const evaluationStudentSchema = z.object({
  id: z.string(),
  studentNumber: z.string(),
  user: z.object({
    firstName: z.string(),
    lastName: z.string(),
  }),
})

export const evaluationDeploymentSchema = z.object({
  id: z.string(),
  status: deploymentStatusSchema,
  supervisorId: z.string(),
  departmentId: z.string(),
  studentProfile: evaluationStudentSchema,
  company: z.object({ id: z.string(), name: z.string() }),
  internship: z.object({ id: z.string(), title: z.string() }),
})

export const evaluationSchema = z.object({
  id: z.string(),
  deploymentId: z.string(),
  supervisorId: z.string(),
  status: evaluationStatusSchema,
  workPerformance: z.number(),
  communication: z.number(),
  professionalism: z.number(),
  teamwork: z.number(),
  punctuality: z.number(),
  overallRating: z.number(),
  strengths: z.string().nullable(),
  improvements: z.string().nullable(),
  comments: z.string().nullable(),
  submittedAt: z.string().nullable(),
  reviewedById: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deployment: evaluationDeploymentSchema,
})

export type Evaluation = z.infer<typeof evaluationSchema>

export const createEvaluationInputSchema = z.object({
  deploymentId: z.string().uuid("Select a valid deployment."),
  workPerformance: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5."),
  communication: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5."),
  professionalism: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5."),
  teamwork: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5."),
  punctuality: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5."),
  strengths: z.string().max(1000, "Cannot exceed 1000 characters.").optional(),
  improvements: z.string().max(1000, "Cannot exceed 1000 characters.").optional(),
  comments: z.string().max(1000, "Cannot exceed 1000 characters.").optional(),
})

export type CreateEvaluationInput = z.infer<typeof createEvaluationInputSchema>

export const updateEvaluationInputSchema = z.object({
  workPerformance: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5.").optional(),
  communication: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5.").optional(),
  professionalism: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5.").optional(),
  teamwork: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5.").optional(),
  punctuality: z.coerce.number().int().min(1, "Rating must be at least 1.").max(5, "Rating cannot exceed 5.").optional(),
  strengths: z.string().max(1000, "Cannot exceed 1000 characters.").optional(),
  improvements: z.string().max(1000, "Cannot exceed 1000 characters.").optional(),
  comments: z.string().max(1000, "Cannot exceed 1000 characters.").optional(),
}).refine((input) => Object.keys(input).length > 0, {
  message: "Update at least one field.",
})

export type UpdateEvaluationInput = z.infer<typeof updateEvaluationInputSchema>

export interface EvaluationEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/** Evaluation calls for supervisors and deans; every method returns the envelope. */
export const evaluationService = {
  list: async (params?: { deploymentId?: string; status?: EvaluationStatus }) => {
    const response = await axiosInstance.get<EvaluationEnvelope<{ evaluations: Evaluation[] }>>(
      "/api/evaluations/v1",
      { params },
    )
    return response.data
  },

  get: async (evaluationId: string) => {
    const response = await axiosInstance.get<EvaluationEnvelope<{ evaluation: Evaluation }>>(
      `/api/evaluations/v1/${evaluationId}`,
    )
    return response.data
  },

  create: async (input: CreateEvaluationInput) => {
    const response = await axiosInstance.post<EvaluationEnvelope<{ evaluation: Evaluation }>>(
      "/api/evaluations/v1",
      input,
    )
    return response.data
  },

  update: async (evaluationId: string, input: UpdateEvaluationInput) => {
    const response = await axiosInstance.patch<EvaluationEnvelope<{ evaluation: Evaluation }>>(
      `/api/evaluations/v1/${evaluationId}`,
      input,
    )
    return response.data
  },

  review: async (evaluationId: string) => {
    const response = await axiosInstance.patch<EvaluationEnvelope<{ evaluation: Evaluation }>>(
      `/api/evaluations/v1/${evaluationId}/review`,
    )
    return response.data
  },
}
