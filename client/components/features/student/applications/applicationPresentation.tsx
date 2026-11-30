"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ApplicationStatus } from "@/services/application.service"

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Not approved",
  WITHDRAWN: "Withdrawn",
}

const STATUS_DOTS: Record<ApplicationStatus, string> = {
  PENDING: "bg-[var(--cpc-gold)]",
  APPROVED: "bg-[var(--cpc-navy)]",
  REJECTED: "bg-[var(--cpc-crimson)]",
  WITHDRAWN: "bg-[var(--cpc-slate)]",
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <Badge
      variant="outline"
      className="h-auto gap-1.5 rounded-md border-[var(--border)] bg-transparent px-2 py-1 text-xs font-medium text-[var(--cpc-navy)]"
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </Badge>
  )
}

export function formatDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })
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
