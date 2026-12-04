"use client"

import { useEffect, useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Inbox, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { reportService, reviewReportInputSchema, type Report, type ReportStatus, type ReviewReportInput } from "@/services/report.service"

const LOADING_ROWS = [0, 1, 2, 3] as const

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "REVISION_REQUESTED", label: "Revision requested" },
  { value: "APPROVED", label: "Approved" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

const STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: "Pending",
  REVIEWED: "Reviewed",
  REVISION_REQUESTED: "Revision requested",
  APPROVED: "Approved",
}

const STATUS_DOTS: Record<ReportStatus, string> = {
  PENDING: "bg-[var(--cpc-gold)]",
  REVIEWED: "bg-[var(--cpc-slate)]",
  REVISION_REQUESTED: "bg-[var(--cpc-crimson)]",
  APPROVED: "bg-[var(--cpc-navy)]",
}

const DECISIONS = [
  { value: "REVIEWED", label: "Mark reviewed" },
  { value: "REVISION_REQUESTED", label: "Request revision" },
  { value: "APPROVED", label: "Approve" },
] as const

function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

function shouldRefresh(error: unknown): boolean {
  const status = errorStatus(error)
  return status === 409 || status === 404
}

function ReportStatusChip({ status }: { status: ReportStatus }) {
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

/** Supervisor-side weekly report review queue. All rows come from the live list endpoint. */
export function Reports() {
  const [status, setStatus] = useState<StatusFilter>("ALL")
  const [reports, setReports] = useState<Report[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reviewTarget, setReviewTarget] = useState<Report | null>(null)
  const [viewTarget, setViewTarget] = useState<Report | null>(null)

  const reviewForm = useForm<ReviewReportInput>({
    resolver: zodResolver(reviewReportInputSchema),
    defaultValues: { status: "REVIEWED", feedback: undefined },
  })
  const { errors: reviewErrors, isSubmitting: isReviewing } = reviewForm.formState

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await reportService.list(status === "ALL" ? undefined : { status })
        if (cancelled) return
        if (response.status !== "success") {
          setReports([])
          setError(response.message || "Could not load reports.")
          return
        }
        setReports(
          (response.data?.reports ?? []).slice().sort((a, b) => {
            const submittedDiff = new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
            return submittedDiff !== 0 ? submittedDiff : new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime()
          }),
        )
      } catch (caught) {
        if (cancelled) return
        setReports([])
        setError(errorMessage(caught, "Could not load reports."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [status, reloadKey])

  const handleStatusChange = (value: string | null) => {
    const next = STATUS_FILTERS.find((filter) => filter.value === value)
    setStatus(next ? next.value : "ALL")
  }

  const openReview = (report: Report) => {
    reviewForm.reset({ status: "REVIEWED", feedback: undefined })
    setReviewTarget(report)
  }

  const closeReview = () => {
    setReviewTarget(null)
    reviewForm.reset()
  }

  const onSubmitReview = async (values: ReviewReportInput) => {
    const target = reviewTarget
    if (!target) return

    setBusyId(target.id)
    try {
      const response = await reportService.review(target.id, values)
      if (response.status === "success" && response.data?.report) {
        const updated = response.data.report
        setReports((current) => current.map((report) => report.id === updated.id ? updated : report))
        closeReview()
        toast.success(response.message || "Report reviewed")
        if (status !== "ALL") setReloadKey((key) => key + 1)
        return
      }
      toast.error(response.message || "Could not review the report.")
      if (response.code === 409 || response.code === 404) {
        closeReview()
        setReloadKey((key) => key + 1)
      }
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not review the report."))
      if (shouldRefresh(caught)) {
        closeReview()
        setReloadKey((key) => key + 1)
      }
    } finally {
      setBusyId(null)
    }
  }

  const rowBusy = (reportId: string) => busyId === reportId
  const reviewBusy = isReviewing || (reviewTarget !== null && busyId === reviewTarget.id)

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Company Supervisor</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Reports
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Review the weekly accomplishment reports your interns submit, and give feedback or request revisions.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={isLoading || busyId !== null}
          className="self-start border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
        >
          {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
          {isLoading ? "Refreshing…" : "Refresh"}
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Select items={STATUS_FILTERS} value={status} onValueChange={handleStatusChange}>
          <SelectTrigger aria-label="Filter reports by status" className="h-9 w-48 data-[size=default]:h-9">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((filter) => (
              <SelectItem key={filter.value} value={filter.value}>{filter.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!isLoading && !error ? (
          <p className="text-sm text-[var(--cpc-slate)]">
            {reports.length} {reports.length === 1 ? "report" : "reports"} shown
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load reports
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            Try again
          </Button>
        </div>
      ) : !isLoading && reports.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No reports in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Choose a different status filter, or refresh the list to check for newly submitted reports.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            Refresh
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[68rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="min-w-[12rem] text-xs text-[var(--cpc-on-navy-muted)]">Internship</TableHead>
                <TableHead className="min-w-[16rem] text-xs text-[var(--cpc-on-navy-muted)]">Week</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Submitted</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Status</TableHead>
                <TableHead className="text-right text-xs text-[var(--cpc-on-navy-muted)]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell className="py-4">
                      <div className="h-4 w-32 rounded bg-[var(--muted)]" />
                      <div className="mt-2 h-3 w-24 rounded bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4"><div className="h-4 w-40 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-48 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-28 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-6 w-28 rounded-md bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4">
                      <div className="ml-auto h-7 w-16 rounded-md bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                reports.map((report) => (
                  <TableRow key={report.id} aria-busy={rowBusy(report.id)} className={cn(rowBusy(report.id) && "opacity-60")}>
                    <TableCell className="whitespace-normal">
                      <span className="block font-medium text-[var(--cpc-navy)]">
                        {fullName(report.deployment.studentProfile.user)}
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                        {report.deployment.studentProfile.studentNumber}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <span className="block text-sm text-[var(--cpc-navy)]">{report.deployment.internship.title}</span>
                      <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{report.deployment.company.name}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                      {formatDate(report.weekStart)} – {formatDate(report.weekEnd)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                      {formatDate(report.submittedAt)}
                    </TableCell>
                    <TableCell><ReportStatusChip status={report.status} /></TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end whitespace-nowrap">
                        {report.status === "PENDING" ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busyId !== null}
                            onClick={() => openReview(report)}
                            className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                          >
                            Review
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setViewTarget(report)}
                            className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                          >
                            View
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={reviewTarget !== null} onOpenChange={(open) => { if (!open && busyId === null) closeReview() }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Review report
            </DialogTitle>
            <DialogDescription>
              Read the submitted activities, then record your decision and feedback.
            </DialogDescription>
          </DialogHeader>

          <dl className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4 sm:grid-cols-2">
            <Detail label="Student">{reviewTarget ? fullName(reviewTarget.deployment.studentProfile.user) : "—"}</Detail>
            <Detail label="Student number">{reviewTarget?.deployment.studentProfile.studentNumber ?? "—"}</Detail>
            <Detail label="Internship">{reviewTarget?.deployment.internship.title ?? "—"}</Detail>
            <Detail label="Company">{reviewTarget?.deployment.company.name ?? "—"}</Detail>
            <Detail label="Week">
              {reviewTarget ? `${formatDate(reviewTarget.weekStart)} – ${formatDate(reviewTarget.weekEnd)}` : "—"}
            </Detail>
            <Detail label="Submitted">{formatDate(reviewTarget?.submittedAt)}</Detail>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--cpc-slate)]">Activities</dt>
              <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">
                {reviewTarget?.activities}
              </dd>
            </div>
          </dl>

          <form id="report-review-form" onSubmit={reviewForm.handleSubmit(onSubmitReview)}>
            <FieldGroup>
              <Controller
                name="status"
                control={reviewForm.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="report-decision">Decision</FieldLabel>
                    <Select
                      items={DECISIONS}
                      value={field.value ?? "REVIEWED"}
                      onValueChange={(value) => {
                        if (value === "REVIEWED" || value === "REVISION_REQUESTED" || value === "APPROVED") field.onChange(value)
                      }}
                    >
                      <SelectTrigger id="report-decision" aria-invalid={fieldState.invalid} className="h-11 w-full data-[size=default]:h-11">
                        <SelectValue placeholder="Select a decision" />
                      </SelectTrigger>
                      <SelectContent>
                        {DECISIONS.map((decision) => (
                          <SelectItem key={decision.value} value={decision.value}>{decision.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Field>
                <FieldLabel htmlFor="report-feedback">Feedback</FieldLabel>
                <Textarea
                  id="report-feedback"
                  rows={4}
                  maxLength={1000}
                  placeholder="Write feedback for the student."
                  aria-invalid={!!reviewErrors.feedback}
                  {...reviewForm.register("feedback", {
                    setValueAs: (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
                  })}
                />
                <FieldError errors={[reviewErrors.feedback]} />
                <p className="text-xs text-[var(--cpc-slate)]">Required when requesting a revision.</p>
              </Field>
            </FieldGroup>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={reviewBusy} onClick={closeReview}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="report-review-form"
              disabled={reviewBusy}
              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
            >
              {reviewBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              Save review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewTarget !== null} onOpenChange={(open) => { if (!open) setViewTarget(null) }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Report details
            </DialogTitle>
            <DialogDescription>This report has already been reviewed.</DialogDescription>
          </DialogHeader>

          <dl className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4 sm:grid-cols-2">
            <Detail label="Student">{viewTarget ? fullName(viewTarget.deployment.studentProfile.user) : "—"}</Detail>
            <Detail label="Student number">{viewTarget?.deployment.studentProfile.studentNumber ?? "—"}</Detail>
            <Detail label="Internship">{viewTarget?.deployment.internship.title ?? "—"}</Detail>
            <Detail label="Company">{viewTarget?.deployment.company.name ?? "—"}</Detail>
            <Detail label="Week">
              {viewTarget ? `${formatDate(viewTarget.weekStart)} – ${formatDate(viewTarget.weekEnd)}` : "—"}
            </Detail>
            <Detail label="Submitted">{formatDate(viewTarget?.submittedAt)}</Detail>
            {viewTarget ? (
              <div className="sm:col-span-2">
                <ReportStatusChip status={viewTarget.status} />
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--cpc-slate)]">Activities</dt>
              <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">
                {viewTarget?.activities}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--cpc-slate)]">Feedback</dt>
              <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">
                {viewTarget?.feedback?.trim() || "No feedback was recorded."}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--cpc-slate)]">Reviewed</dt>
              <dd className="mt-1 text-sm text-[var(--cpc-navy)]">{formatDate(viewTarget?.reviewedAt)}</dd>
            </div>
          </dl>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewTarget(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
