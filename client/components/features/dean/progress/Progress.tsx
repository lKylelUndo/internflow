"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Inbox, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { deploymentService, type Deployment, type DeploymentStatus } from "@/services/deployment.service"
import { evaluationService, type Evaluation, type EvaluationStatus } from "@/services/evaluation.service"
import { reportService, type Report } from "@/services/report.service"

const LOADING_ROWS = [0, 1, 2, 3]
const TABLE_COLUMNS = 7

const PLACEMENT_FILTERS = [
  { value: "ALL", label: "All placements" },
  { value: "ACTIVE", label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
] as const

type PlacementFilter = (typeof PLACEMENT_FILTERS)[number]["value"]
type ScoreField = "workPerformance" | "communication" | "professionalism" | "teamwork" | "punctuality"

const STATUS_LABELS: Record<EvaluationStatus, string> = {
  PENDING: "Pending",
  SUBMITTED: "Submitted",
  REVIEWED: "Reviewed",
}

const STATUS_DOTS: Record<EvaluationStatus, string> = {
  PENDING: "bg-[var(--cpc-gold)]",
  SUBMITTED: "bg-[var(--cpc-navy)]",
  REVIEWED: "bg-[var(--cpc-slate)]",
}

const SCORE_FIELDS: { name: ScoreField; label: string }[] = [
  { name: "workPerformance", label: "Work performance" },
  { name: "communication", label: "Communication" },
  { name: "professionalism", label: "Professionalism" },
  { name: "teamwork", label: "Teamwork" },
  { name: "punctuality", label: "Punctuality" },
]

type ReportCounts = { total: number; approved: number; pending: number; revisionRequested: number; reviewed: number }

const ZERO_REPORT_COUNTS: ReportCounts = { total: 0, approved: 0, pending: 0, revisionRequested: 0, reviewed: 0 }

function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function count(value: number): string {
  return value.toLocaleString("en-PH")
}

function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

function initials(user: { firstName: string; lastName: string }): string {
  const first = user.firstName?.trim().charAt(0) ?? ""
  const last = user.lastName?.trim().charAt(0) ?? ""
  return `${first}${last}`.toUpperCase() || "S"
}

function formatDate(value?: string | null): string {
  if (!value) return "Not recorded"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Not recorded"
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(date)
}

function ratingLabel(rating: number): string {
  const value = Number(rating)
  return Number.isFinite(value) ? `${value.toFixed(1)} / 5` : "Not recorded"
}

function hoursPercent(completed: number, required: number): number {
  if (!Number.isFinite(required) || required <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((completed / required) * 100)))
}

function isActive(status: DeploymentStatus): boolean {
  return status === "DEPLOYED" || status === "IN_PROGRESS"
}

function matchesFilter(deployment: Deployment, filter: PlacementFilter): boolean {
  if (filter === "ALL") return true
  if (filter === "ACTIVE") return isActive(deployment.status)
  return deployment.status === filter
}

function reportLine(counts: ReportCounts): string {
  if (counts.total === 0) return "No reports submitted"
  const parts = [
    counts.approved > 0 ? `${count(counts.approved)} approved` : null,
    counts.pending > 0 ? `${count(counts.pending)} pending` : null,
    counts.revisionRequested > 0 ? `${count(counts.revisionRequested)} revision requested` : null,
    counts.reviewed > 0 ? `${count(counts.reviewed)} reviewed` : null,
  ].filter((part): part is string => part !== null)
  return parts.join(", ")
}

function EvaluationStatusChip({ status }: { status: EvaluationStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-[var(--cpc-slate)]">{label}</dt>
      <dd className="mt-1 text-sm text-[var(--cpc-navy)]">{children}</dd>
    </div>
  )
}

/** Dean workspace for placement monitoring and submitted evaluation review. */
export function Progress() {
  const [status, setStatus] = useState<PlacementFilter>("ALL")
  const [deployments, setDeployments] = useState<Deployment[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [evaluations, setEvaluations] = useState<Evaluation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reviewingId, setReviewingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const [deploymentResponse, reportResponse, evaluationResponse] = await Promise.all([
          deploymentService.list(),
          reportService.list(),
          evaluationService.list(),
        ])
        if (cancelled) return

        const failure = deploymentResponse.status !== "success"
          ? deploymentResponse.message
          : reportResponse.status !== "success"
            ? reportResponse.message
            : evaluationResponse.status !== "success"
              ? evaluationResponse.message
              : null
        if (failure) {
          setDeployments([])
          setReports([])
          setEvaluations([])
          setError(failure || "Could not load placement progress.")
          return
        }

        setDeployments(deploymentResponse.data?.deployments ?? [])
        setReports(reportResponse.data?.reports ?? [])
        setEvaluations(evaluationResponse.data?.evaluations ?? [])
      } catch (caught) {
        if (cancelled) return
        setDeployments([])
        setReports([])
        setEvaluations([])
        setError(errorMessage(caught, "Could not load placement progress."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reportCountsByDeployment = useMemo(() => {
    const totals = new Map<string, ReportCounts>()
    for (const report of reports) {
      const current = totals.get(report.deploymentId) ?? { ...ZERO_REPORT_COUNTS }
      current.total += 1
      if (report.status === "APPROVED") current.approved += 1
      if (report.status === "PENDING") current.pending += 1
      if (report.status === "REVISION_REQUESTED") current.revisionRequested += 1
      if (report.status === "REVIEWED") current.reviewed += 1
      totals.set(report.deploymentId, current)
    }
    return totals
  }, [reports])

  const evaluationByDeployment = useMemo(() => {
    const byDeployment = new Map<string, Evaluation>()
    for (const evaluation of evaluations) byDeployment.set(evaluation.deploymentId, evaluation)
    return byDeployment
  }, [evaluations])

  const deploymentById = useMemo(
    () => new Map(deployments.map((deployment): [string, Deployment] => [deployment.id, deployment])),
    [deployments],
  )

  const activeCount = deployments.filter((deployment) => isActive(deployment.status)).length
  const completedCount = deployments.filter((deployment) => deployment.status === "COMPLETED").length
  const submittedEvaluations = evaluations.filter((evaluation) => evaluation.status === "SUBMITTED").length
  const pendingEvaluations = evaluations.filter((evaluation) => evaluation.status === "PENDING").length
  const reviewedEvaluations = evaluations.filter((evaluation) => evaluation.status === "REVIEWED").length
  const pendingReports = reports.filter((report) => report.status === "PENDING").length
  const revisionReports = reports.filter((report) => report.status === "REVISION_REQUESTED").length

  const initialLoading = isLoading && deployments.length === 0 && reports.length === 0 && evaluations.length === 0
  const noRecords = deployments.length === 0 && reports.length === 0 && evaluations.length === 0
  const visibleDeployments = deployments.filter((deployment) => matchesFilter(deployment, status))
  const selectedEvaluation = evaluations.find((evaluation) => evaluation.id === selectedId) ?? null
  const selectedDeployment = selectedEvaluation ? deploymentById.get(selectedEvaluation.deploymentId) : undefined

  const summaryCards = [
    { label: "Active placements", value: count(activeCount), detail: "Deployed or in progress" },
    { label: "Awaiting evaluation review", value: count(submittedEvaluations), detail: "Submitted by supervisors" },
    { label: "Reports pending", value: count(pendingReports), detail: "Awaiting supervisor review" },
    { label: "Completed placements", value: count(completedCount), detail: "Finished placements" },
  ]

  const handleReview = async () => {
    const target = selectedEvaluation
    if (!target || target.status !== "SUBMITTED" || reviewingId !== null) return

    setReviewingId(target.id)
    try {
      const response = await evaluationService.review(target.id)
      if (response.status !== "success" || !response.data?.evaluation) {
        toast.error(response.message || "Could not mark the evaluation as reviewed.")
        return
      }
      const updated = response.data.evaluation
      setEvaluations((current) => current.map((evaluation) => evaluation.id === updated.id ? updated : evaluation))
      toast.success(response.message || "Evaluation reviewed successfully")
      setSelectedId(null)
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not mark the evaluation as reviewed."))
    } finally {
      setReviewingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Dean</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Progress and evaluations
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Follow hours and weekly reports across your department, then review evaluations submitted by company supervisors.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={isLoading || reviewingId !== null}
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

      <section
        aria-label="Placement summary"
        className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-card px-5 py-5">
            <p className="text-xs font-medium text-[var(--cpc-slate)]">{card.label}</p>
            {initialLoading ? (
              <Skeleton className="mt-3 h-8 w-16" />
            ) : (
              <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[var(--cpc-navy)]">{card.value}</p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">{card.detail}</p>
          </div>
        ))}
      </section>

      <section
        aria-label="Monitoring summary"
        className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2"
      >
        <div className="bg-card px-5 py-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-medium text-[var(--cpc-navy)]">Reports needing attention</h2>
            {initialLoading ? (
              <Skeleton className="h-6 w-10 shrink-0" />
            ) : (
              <span className="font-serif text-2xl font-semibold tabular-nums text-[var(--cpc-crimson)]">
                {count(pendingReports + revisionReports)}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">
            {count(pendingReports)} awaiting supervisor review, {count(revisionReports)} revision requested
          </p>
        </div>
        <div className="bg-card px-5 py-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-medium text-[var(--cpc-navy)]">Evaluations awaiting review</h2>
            {initialLoading ? (
              <Skeleton className="h-6 w-10 shrink-0" />
            ) : (
              <span className="font-serif text-2xl font-semibold tabular-nums text-[var(--cpc-navy)]">
                {count(submittedEvaluations)}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">
            {count(pendingEvaluations)} pending with supervisors, {count(reviewedEvaluations)} reviewed
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Select
          items={PLACEMENT_FILTERS}
          value={status}
          onValueChange={(value) => {
            const next = PLACEMENT_FILTERS.find((filter) => filter.value === value)
            setStatus(next ? next.value : "ALL")
          }}
        >
          <SelectTrigger aria-label="Filter placements by status" className="h-9 w-48 data-[size=default]:h-9">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {PLACEMENT_FILTERS.map((filter) => (
              <SelectItem key={filter.value} value={filter.value}>{filter.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!isLoading && !error ? (
          <p className="text-sm text-[var(--cpc-slate)]">
            {count(visibleDeployments.length)} {visibleDeployments.length === 1 ? "placement" : "placements"} shown
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load placement progress
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            Try again
          </Button>
        </div>
      ) : !isLoading && noRecords ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No placement progress yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Placements, weekly reports, and supervisor evaluations will appear here once interns are deployed.
          </p>
        </div>
      ) : !isLoading && visibleDeployments.length === 0 && deployments.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No placements on record
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Weekly reports and supervisor evaluations will appear here once interns are deployed.
          </p>
        </div>
      ) : !isLoading && visibleDeployments.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No placements in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Choose another status to see the rest of the department.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setStatus("ALL")}
            className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            Clear filter
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[68rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[13rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="min-w-[12rem] text-xs text-[var(--cpc-on-navy-muted)]">Placement</TableHead>
                <TableHead className="min-w-[11rem] text-xs text-[var(--cpc-on-navy-muted)]">Supervisor</TableHead>
                <TableHead className="min-w-[10rem] text-xs text-[var(--cpc-on-navy-muted)]">Hours</TableHead>
                <TableHead className="min-w-[11rem] text-xs text-[var(--cpc-on-navy-muted)]">Reports</TableHead>
                <TableHead className="min-w-[8rem] text-xs text-[var(--cpc-on-navy-muted)]">Evaluation</TableHead>
                <TableHead className="min-w-[7rem] text-right text-xs text-[var(--cpc-on-navy-muted)]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell colSpan={TABLE_COLUMNS} className="py-4">
                      <Skeleton className="h-7 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                visibleDeployments.map((deployment) => {
                  const evaluation = evaluationByDeployment.get(deployment.id)
                  const reportCounts = reportCountsByDeployment.get(deployment.id) ?? ZERO_REPORT_COUNTS
                  const percent = hoursPercent(deployment.completedHours, deployment.requiredHours)
                  const rowBusy = reviewingId === evaluation?.id
                  const studentName = fullName(deployment.studentProfile.user)

                  return (
                    <TableRow key={deployment.id} aria-busy={rowBusy} className={cn(rowBusy && "opacity-60")}>
                      <TableCell className="whitespace-normal">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cpc-parchment)] font-serif text-sm font-semibold text-[var(--cpc-navy)]" aria-hidden="true">
                            {initials(deployment.studentProfile.user)}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-medium text-[var(--cpc-navy)]">{studentName}</span>
                            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                              {deployment.studentProfile.studentNumber}
                            </span>
                            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                              Year {deployment.studentProfile.yearLevel}
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">{deployment.company.name}</span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{deployment.internship.title}</span>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">
                          {fullName(deployment.supervisor.user)}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                          {deployment.supervisor.position || "Position not provided"}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className="block text-sm font-medium text-[var(--cpc-navy)]">
                          {count(deployment.completedHours)} / {count(deployment.requiredHours)} hrs
                        </span>
                        <div
                          className="mt-2 h-1.5 w-24 overflow-hidden rounded-full bg-[var(--muted)]"
                          role="progressbar"
                          aria-label={`Hours completed for ${studentName}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={percent}
                          aria-valuetext={`${percent}% complete`}
                        >
                          <div className="h-full rounded-full bg-[var(--cpc-navy)]" style={{ width: `${percent}%` }} />
                        </div>
                        <span className="mt-1 block text-xs text-[var(--cpc-slate)]">{percent}% complete</span>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className="block text-sm font-medium text-[var(--cpc-navy)]">
                          {count(reportCounts.total)} {reportCounts.total === 1 ? "report" : "reports"}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--cpc-slate)]">
                          {reportLine(reportCounts)}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {evaluation ? (
                          <EvaluationStatusChip status={evaluation.status} />
                        ) : (
                          <span className="text-xs text-[var(--cpc-slate)]">Not submitted</span>
                        )}
                        {evaluation?.submittedAt ? (
                          <span className="mt-1 block text-xs text-[var(--cpc-slate)]">
                            Submitted {formatDate(evaluation.submittedAt)}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end whitespace-nowrap">
                          {evaluation?.status === "SUBMITTED" ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setSelectedId(evaluation.id)}
                              disabled={reviewingId !== null}
                              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                            >
                              {rowBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                              Review
                            </Button>
                          ) : evaluation ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedId(evaluation.id)}
                              className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                            >
                              View
                            </Button>
                          ) : (
                            <span className="text-xs text-[var(--cpc-slate)]">No action</span>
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

      <Dialog open={selectedEvaluation !== null} onOpenChange={(open) => { if (!open && reviewingId === null) setSelectedId(null) }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {selectedEvaluation?.status === "SUBMITTED" ? "Review evaluation" : "Evaluation details"}
            </DialogTitle>
            <DialogDescription>
              {selectedEvaluation?.status === "SUBMITTED"
                ? "Read the supervisor's evaluation, then mark it reviewed."
                : "This evaluation is read only."}
            </DialogDescription>
          </DialogHeader>

          {selectedEvaluation ? (
            <div className="space-y-5">
              <dl className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4 sm:grid-cols-2">
                <Detail label="Student">{fullName(selectedEvaluation.deployment.studentProfile.user)}</Detail>
                <Detail label="Student number">{selectedEvaluation.deployment.studentProfile.studentNumber}</Detail>
                <Detail label="Internship">{selectedEvaluation.deployment.internship.title}</Detail>
                <Detail label="Company">{selectedEvaluation.deployment.company.name}</Detail>
                <Detail label="Supervisor">
                  {selectedDeployment ? fullName(selectedDeployment.supervisor.user) : "Not listed"}
                </Detail>
                <Detail label="Supervisor position">
                  {selectedDeployment?.supervisor.position || "Not provided"}
                </Detail>
                <Detail label="Submitted">{formatDate(selectedEvaluation.submittedAt)}</Detail>
                <div>
                  <dt className="text-xs font-medium text-[var(--cpc-slate)]">Status</dt>
                  <dd className="mt-1"><EvaluationStatusChip status={selectedEvaluation.status} /></dd>
                </div>
              </dl>

              <section aria-label="Evaluation scores">
                <div className="flex items-baseline justify-between gap-4 border-b border-[var(--border)] pb-3">
                  <h3 className="text-sm font-medium text-[var(--cpc-navy)]">Overall rating</h3>
                  <p className="font-serif text-3xl font-semibold tabular-nums text-[var(--cpc-navy)]">
                    {ratingLabel(selectedEvaluation.overallRating)}
                  </p>
                </div>
                <dl className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-card">
                  {SCORE_FIELDS.map((field) => (
                    <div key={field.name} className="flex items-center justify-between gap-4 px-4 py-2.5">
                      <dt className="text-sm text-[var(--cpc-slate)]">{field.label}</dt>
                      <dd className="text-sm font-medium tabular-nums text-[var(--cpc-navy)]">
                        {selectedEvaluation[field.name]} / 5
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <dl className="grid gap-4 border-t border-[var(--border)] pt-4">
                <Detail label="Strengths">{selectedEvaluation.strengths?.trim() || "None recorded."}</Detail>
                <Detail label="Areas to improve">{selectedEvaluation.improvements?.trim() || "None recorded."}</Detail>
                <Detail label="Additional comments">{selectedEvaluation.comments?.trim() || "None recorded."}</Detail>
                {selectedEvaluation.status === "REVIEWED" ? (
                  <Detail label="Reviewed">{formatDate(selectedEvaluation.reviewedAt)}</Detail>
                ) : null}
              </dl>
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={reviewingId !== null} onClick={() => setSelectedId(null)}>
              Close
            </Button>
            {selectedEvaluation?.status === "SUBMITTED" ? (
              <Button
                type="button"
                onClick={handleReview}
                disabled={reviewingId !== null}
                className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
              >
                {reviewingId !== null ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                Mark reviewed
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
