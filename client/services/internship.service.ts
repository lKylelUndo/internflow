import { z } from "zod"

import { axiosInstance } from "@/lib/axios"

export const internshipCompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  departmentId: z.string(),
  isActive: z.boolean(),
})

export const internshipSchema = z.object({
  id: z.string(),
  companyId: z.string(),
  title: z.string(),
  description: z.string(),
  slots: z.number(),
  isOpen: z.boolean(),
  deadline: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  company: internshipCompanySchema,
})

export type InternshipCompany = z.infer<typeof internshipCompanySchema>
export type Internship = z.infer<typeof internshipSchema>

export const createInternshipInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(150, "Title cannot exceed 150 characters."),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(5000, "Description cannot exceed 5000 characters."),
  slots: z.coerce.number().int().min(1, "Slots must be at least 1.").max(100, "Slots cannot exceed 100.").optional(),
  deadline: z.string().optional(),
})

export type CreateInternshipInput = z.infer<typeof createInternshipInputSchema>

export const updateInternshipInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(150, "Title cannot exceed 150 characters.").optional(),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(5000, "Description cannot exceed 5000 characters.").optional(),
  slots: z.coerce.number().int().min(1, "Slots must be at least 1.").max(100, "Slots cannot exceed 100.").optional(),
  isOpen: z.boolean().optional(),
  deadline: z.string().nullable().optional(),
}).refine((input) => Object.keys(input).length > 0, {
  message: "Update at least one field.",
})

export type UpdateInternshipInput = z.infer<typeof updateInternshipInputSchema>

export interface InternshipEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/** Student-facing reads for internship opportunities. */
export const internshipService = {
  /** Open internships in the student's own department; no pagination. */
  listStudentInternships: async () => {
    const response = await axiosInstance.get<InternshipEnvelope<{ internships: Internship[] }>>(
      "/api/internships/v1",
    )
    return response.data
  },

  getStudentInternship: async (internshipId: string) => {
    const response = await axiosInstance.get<InternshipEnvelope<{ internship: Internship }>>(
      `/api/internships/v1/${internshipId}`,
    )
    return response.data
  },

  listSupervisorInternships: async (params?: { isOpen?: boolean }) => {
    const response = await axiosInstance.get<InternshipEnvelope<{ internships: Internship[] }>>(
      "/api/internships/v1",
      { params },
    )
    return response.data
  },

  getSupervisorInternship: async (internshipId: string) => {
    const response = await axiosInstance.get<InternshipEnvelope<{ internship: Internship }>>(
      `/api/internships/v1/${internshipId}`,
    )
    return response.data
  },

  create: async (input: CreateInternshipInput) => {
    const response = await axiosInstance.post<InternshipEnvelope<{ internship: Internship }>>(
      "/api/internships/v1",
      input,
    )
    return response.data
  },

  update: async (internshipId: string, input: UpdateInternshipInput) => {
    const response = await axiosInstance.patch<InternshipEnvelope<{ internship: Internship }>>(
      `/api/internships/v1/${internshipId}`,
      input,
    )
    return response.data
  },
}
