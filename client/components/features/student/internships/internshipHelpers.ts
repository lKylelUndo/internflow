import type { ApplicationStatus } from "@/services/application.service"

export interface BackendErrorPayload {
  code?: number
  status?: string
  message?: string
  path?: string
  errors?: { path: string; message: string }[]
}

interface AxiosLikeError {
  response?: { status?: number; data?: BackendErrorPayload }
  message?: string
}

export interface MinimalEnvelope {
  status: "success" | "error"
  message: string
}

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Not approved",
  WITHDRAWN: "Withdrawn",
}

export function backendErrorPayload(error: unknown): BackendErrorPayload | null {
  const payload = (error as AxiosLikeError | null)?.response?.data
  return payload && typeof payload === "object" ? payload : null
}

export function errorStatus(error: unknown): number | null {
  const axiosError = error as AxiosLikeError | null
  const status = axiosError?.response?.status ?? axiosError?.response?.data?.code
  return typeof status === "number" ? status : null
}

export function errorMessage(error: unknown, fallback: string): string {
  const message = backendErrorPayload(error)?.message
  if (typeof message === "string" && message.trim()) return message
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

export function settledFailureMessage(result: PromiseSettledResult<MinimalEnvelope>, fallback: string): string | null {
  if (result.status === "fulfilled") {
    return result.value.status === "success" ? null : result.value.message || fallback
  }
  return errorMessage(result.reason, fallback)
}

export function formatDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-PH")
}

export function formatDeadline(value?: string | null): string {
  const formatted = formatDate(value)
  return formatted === "—" ? "No deadline set" : formatted
}

export function humanizeStatus(value?: string | null): string {
  if (!value) return "Not provided"
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

export function applicationStatusCopy(status: ApplicationStatus): string {
  switch (status) {
    case "PENDING":
      return "Your application is pending review by the internship office."
    case "APPROVED":
      return "Your application has been approved."
    case "REJECTED":
      return "Your application was not approved."
    case "WITHDRAWN":
      return "You withdrew this application. You can resubmit it if you are still interested."
  }
}
