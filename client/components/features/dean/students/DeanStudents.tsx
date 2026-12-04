"use client"

import { useEffect, useState } from "react"
import { Ban, Inbox, LoaderCircle, RotateCw, ShieldCheck, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { studentService, type EligibilityStatus, type StudentProfile } from "@/services/student.service"
import { cn } from "@/lib/utils"

type Filter = EligibilityStatus | "ALL"
type Decision = Extract<EligibilityStatus, "ELIGIBLE" | "INELIGIBLE">

const FILTERS: { value: Filter; label: string; countLabel?: string; empty: string }[] = [
  {
    value: "ALL",
    label: "All",
    empty: "No students have been added to your department yet. Student records will appear here once registered.",
  },
  {
    value: "PENDING",
    label: "Pending",
    countLabel: "pending",
    empty: "No students are awaiting an eligibility decision right now.",
  },
  {
    value: "ELIGIBLE",
    label: "Eligible",
    countLabel: "eligible",
    empty: "No eligible students yet. Students you mark eligible will appear here.",
  },
  {
    value: "INELIGIBLE",
    label: "Ineligible",
    countLabel: "ineligible",
    empty: "No ineligible students. Students you mark ineligible will appear here.",
  },
]

const LOADING_ROWS = [0, 1, 2, 3]

const UPDATE_FALLBACK = "Could not update the student's eligibility."

function fullName(student: StudentProfile): string {
  const user = student.user
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student account"
}

function initials(student: StudentProfile): string {
  const first = student.user.firstName?.trim().charAt(0) ?? ""
  const last = student.user.lastName?.trim().charAt(0) ?? ""
  return `${first}${last}`.toUpperCase() || "S"
}

function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function statusLabel(status: EligibilityStatus): string {
  if (status === "PENDING") return "Pending"
  if (status === "ELIGIBLE") return "Eligible"
  return "Ineligible"
}

function statusDotClass(status: EligibilityStatus): string {
  if (status === "PENDING") return "bg-[var(--cpc-gold)]"
  if (status === "ELIGIBLE") return "bg-[var(--cpc-navy)]"
  return "bg-[var(--cpc-crimson)]"
}

function formatVerified(value?: string | null): string {
  if (!value) return "Not yet"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Not yet" : date.toLocaleDateString("en-PH")
}

function StatusChip({ status }: { status: EligibilityStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusDotClass(status))} aria-hidden="true" />
      {statusLabel(status)}
    </span>
  )
}

/**
 * Dean-side student eligibility queue. Reads only the live student endpoints;
 * every decision is confirmed first, reports the backend message, and refetches
 * the current filter.
 */
export function DeanStudents() {
  const [filter, setFilter] = useState<Filter>("ALL")
  const [students, setStudents] = useState<StudentProfile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [actionId, setActionId] = useState<string | null>(null)
  const [actionKind, setActionKind] = useState<Decision | null>(null)
  const [eligibilityTarget, setEligibilityTarget] = useState<StudentProfile | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await studentService.list(filter === "ALL" ? undefined : filter)
        if (cancelled) return
        if (response.status !== "success") {
          setStudents([])
          setError(response.message || "Could not load student records.")
          return
        }
        setStudents(response.data?.students ?? [])
      } catch (caught) {
        if (cancelled) return
        setStudents([])
        setError(errorMessage(caught, "Could not load student records."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [filter, reloadKey])

  const openDecision = (student: StudentProfile, decision: Decision) => {
    setEligibilityTarget(student)
    setActionKind(decision)
  }

  const closeDecision = () => {
    if (actionId) return
    setEligibilityTarget(null)
    setActionKind(null)
  }

  const handleUpdateEligibility = async () => {
    const target = eligibilityTarget
    const decision = actionKind
    if (!target || !decision) return

    const userId = target.userId
    setActionId(userId)
    try {
      const response = await studentService.updateEligibility(userId, decision)
      if (response.status === "success") {
        toast.success(response.message || "Student eligibility updated.")
        setEligibilityTarget(null)
        setActionKind(null)
        setReloadKey((key) => key + 1)
      } else {
        toast.error(response.message || UPDATE_FALLBACK)
      }
    } catch (caught) {
      toast.error(errorMessage(caught, UPDATE_FALLBACK))
    } finally {
      setActionId(null)
    }
  }

  const activeFilter = FILTERS.find((item) => item.value === filter) ?? FILTERS[0]
  const noun = students.length === 1 ? "student" : "students"
  const countPhrase = activeFilter.countLabel
    ? `${students.length} ${activeFilter.countLabel} ${noun}`
    : `${students.length} ${noun} in your department`
  const confirmingEligible = actionKind === "ELIGIBLE"
  const decisionBusy = actionId !== null && actionId === eligibilityTarget?.userId

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Dean</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Student eligibility
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Review and update the eligibility of students in your department before they are deployed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center gap-2 self-start text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline disabled:opacity-60 disabled:no-underline"
        >
          {isLoading ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Filter students by eligibility status" className="inline-flex flex-wrap gap-1 rounded-lg border border-[var(--border)] p-1">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                filter === item.value
                  ? "bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)]"
                  : "text-[var(--cpc-navy)] hover:bg-[var(--cpc-parchment)]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        {!isLoading && !error ? (
          <p className="text-sm text-[var(--cpc-slate)]">{countPhrase}</p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load student records
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)} className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
            Try again
          </Button>
        </div>
      ) : !isLoading && students.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No students in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {activeFilter.empty}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[56rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[16rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Program</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Year level</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Eligibility</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Verified</TableHead>
                <TableHead className="text-right text-xs text-[var(--cpc-on-navy-muted)]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell colSpan={6} className="py-4">
                      <div className="h-6 w-full rounded bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                students.map((student) => {
                  const rowBusy = actionId === student.userId
                  const status = student.eligibilityStatus
                  return (
                    <TableRow key={student.id}>
                      <TableCell className="whitespace-normal">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cpc-parchment)] font-serif text-sm font-semibold text-[var(--cpc-navy)]">
                            {initials(student)}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-medium text-[var(--cpc-navy)]">{fullName(student)}</span>
                            <span className="mt-0.5 block break-all text-xs text-[var(--cpc-slate)]">{student.user.email}</span>
                            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">No. {student.studentNumber}</span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">{student.program?.name ?? "Program not assigned"}</span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{student.program?.code ?? "No code"}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">Year {student.yearLevel}</TableCell>
                      <TableCell><StatusChip status={status} /></TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">{formatVerified(student.eligibilityVerifiedAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                          {status === "PENDING" ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={rowBusy || isLoading}
                              onClick={() => openDecision(student, "ELIGIBLE")}
                              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                            >
                              <ShieldCheck aria-hidden="true" />
                              Mark eligible
                            </Button>
                          ) : null}
                          {status === "PENDING" || status === "ELIGIBLE" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={rowBusy || isLoading}
                              onClick={() => openDecision(student, "INELIGIBLE")}
                              className="border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
                            >
                              <Ban aria-hidden="true" />
                              Mark ineligible
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={rowBusy || isLoading}
                              onClick={() => openDecision(student, "ELIGIBLE")}
                              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                            >
                              <ShieldCheck aria-hidden="true" />
                              Mark eligible
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={eligibilityTarget !== null} onOpenChange={(open) => { if (!open) closeDecision() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {confirmingEligible ? "Mark student eligible" : "Mark student ineligible"}
            </DialogTitle>
            <DialogDescription>
              {confirmingEligible
                ? `Mark ${eligibilityTarget ? fullName(eligibilityTarget) : "this student"} as eligible? This changes their deployment eligibility and allows them to be considered for internship placement.`
                : `Mark ${eligibilityTarget ? fullName(eligibilityTarget) : "this student"} as ineligible? This changes their deployment eligibility and removes them from placement consideration until this decision is updated.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={decisionBusy} onClick={closeDecision}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={decisionBusy}
              onClick={handleUpdateEligibility}
              className={confirmingEligible
                ? "bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                : "bg-[var(--cpc-crimson)] text-[var(--cpc-crimson-foreground)] hover:bg-[var(--cpc-crimson)]/90"}
            >
              {decisionBusy ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : confirmingEligible ? (
                <ShieldCheck aria-hidden="true" />
              ) : (
                <Ban aria-hidden="true" />
              )}
              {confirmingEligible ? "Mark eligible" : "Mark ineligible"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
