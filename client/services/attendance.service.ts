import { z } from "zod"

import { axiosInstance } from "@/lib/axios"
import { deploymentStatusSchema } from "@/services/deployment.service"

export const attendanceStatusSchema = z.enum(["PRESENT", "LATE", "HALF_DAY", "ABSENT"])

export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>

export const attendanceStudentSchema = z.object({
  id: z.string(),
  studentNumber: z.string(),
  user: z.object({
    firstName: z.string(),
    lastName: z.string(),
  }),
})

export const attendanceDeploymentSchema = z.object({
  id: z.string(),
  status: deploymentStatusSchema,
  supervisorId: z.string(),
  departmentId: z.string(),
  studentProfile: attendanceStudentSchema,
  company: z.object({ id: z.string(), name: z.string() }),
  internship: z.object({ id: z.string(), title: z.string() }),
})

export const attendanceSchema = z.object({
  id: z.string(),
  deploymentId: z.string(),
  date: z.string(),
  timeIn: z.string().nullable(),
  timeOut: z.string().nullable(),
  hoursRendered: z.number(),
  status: attendanceStatusSchema,
  remarks: z.string().nullable(),
  verifiedById: z.string().nullable(),
  verifiedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deployment: attendanceDeploymentSchema,
})

export type Attendance = z.infer<typeof attendanceSchema>

export interface AttendanceEnvelope<T = unknown> {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  path?: string
  errors?: { path: string; message: string }[]
}

/** Supervisor-side attendance review calls; every method returns the envelope. */
export const attendanceService = {
  list: async (params?: { deploymentId?: string; status?: AttendanceStatus }) => {
    const response = await axiosInstance.get<AttendanceEnvelope<{ attendances: Attendance[] }>>(
      "/api/attendance/v1",
      { params },
    )
    return response.data
  },

  get: async (attendanceId: string) => {
    const response = await axiosInstance.get<AttendanceEnvelope<{ attendance: Attendance }>>(
      `/api/attendance/v1/${attendanceId}`,
    )
    return response.data
  },

  verify: async (attendanceId: string) => {
    const response = await axiosInstance.patch<AttendanceEnvelope<{ attendance: Attendance }>>(
      `/api/attendance/v1/${attendanceId}/verify`,
    )
    return response.data
  },
}
