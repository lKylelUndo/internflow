import type { AttendanceStatus } from "@/services/attendance.service"
import type { DeploymentStatus } from "@/services/deployment.service"
import type { EvaluationStatus } from "@/services/evaluation.service"
import type { ReportStatus } from "@/services/report.service"

const MANILA_TIME_ZONE = "Asia/Manila"

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: MANILA_TIME_ZONE,
}

const SHORT_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: MANILA_TIME_ZONE,
}

export function formatDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-PH", DATE_FORMAT).format(date)
}

export function formatShortDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-PH", SHORT_DATE_FORMAT).format(date)
}

export function formatTime(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: MANILA_TIME_ZONE })
}

export function timeRange(timeIn: string | null, timeOut: string | null): string {
  const start = formatTime(timeIn)
  const end = formatTime(timeOut)
  if (start === "—" && end === "—") return "No time logged"
  return `${start} – ${end}`
}

export function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

export function count(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString("en-PH") : "0"
}

export function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

export function errorStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } })?.response?.status
}

export function isActiveStatus(status: DeploymentStatus): boolean {
  return status === "DEPLOYED" || status === "IN_PROGRESS"
}

export const DEPLOYMENT_STATUS_LABELS: Record<DeploymentStatus, string> = {
  PENDING_ACCEPTANCE: "Pending acceptance",
  DEPLOYED: "Deployed",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
}

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  LATE: "Late",
  HALF_DAY: "Half day",
  ABSENT: "Absent",
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: "Pending",
  REVIEWED: "Reviewed",
  REVISION_REQUESTED: "Revision requested",
  APPROVED: "Approved",
}

export const EVALUATION_STATUS_LABELS: Record<EvaluationStatus, string> = {
  PENDING: "Pending",
  SUBMITTED: "Submitted",
  REVIEWED: "Reviewed",
}

export function hoursPercent(completed: number, required: number): number {
  if (!Number.isFinite(required) || required <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((completed / required) * 100)))
}

function manilaParts(value: string): Intl.DateTimeFormatPart[] | null {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(parsed)
}

function partValue(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((part) => part.type === type)?.value ?? ""
}

/** Extracts a YYYY-MM-DD value for a native date input from an API timestamp. */
export function toDateInputValue(value?: string | null): string {
  if (!value) return ""
  const parts = manilaParts(value)
  if (!parts) return ""
  const year = partValue(parts, "year")
  const month = partValue(parts, "month")
  const day = partValue(parts, "day")
  return year && month && day ? `${year}-${month}-${day}` : ""
}

/** Extracts a Manila HH:mm value for a native time input from an API timestamp. */
export function toTimeInputValue(value?: string | null): string {
  if (!value) return ""
  const parts = manilaParts(value)
  if (!parts) return ""
  const hour = partValue(parts, "hour")
  const minute = partValue(parts, "minute")
  return hour && minute ? `${hour}:${minute}` : ""
}

/** Validates a date-only input and returns its ISO representation, or null. */
export function toIsoDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null
  return parsed.toISOString()
}

/** Combines a validated date and time into the ISO string expected by the API. */
export function toIsoDateTime(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null
  const parsed = new Date(`${date}T${time}:00+08:00`)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}
