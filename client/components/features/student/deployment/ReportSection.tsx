"use client"

import { useEffect, useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Inbox, LoaderCircle, Pencil, Plus, TriangleAlert } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { count, errorMessage, errorStatus, formatShortDate, REPORT_STATUS_LABELS, toDateInputValue, toIsoDate } from "@/components/features/student/deployment/deploymentHelpers"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { reportService, type Report, type ReportStatus } from "@/services/report.service"

const STATUS_DOTS: Record<ReportStatus, string> = {
  PENDING: "bg-[var(--cpc-gold)]",
  REVIEWED: "bg-[var(--cpc-slate)]",
  REVISION_REQUESTED: "bg-[var(--cpc-crimson)]",
  APPROVED: "bg-[var(--cpc-navy)]",
}

const reportFormSchema = z.object({
  weekStart: z.string().min(1, "Week start is required."),
  weekEnd: z.string().min(1, "Week end is required."),
  activities: z.string().trim().min(10, "Write at least 10 characters about your activities.").max(5000, "Activities cannot exceed 5000 characters."),
}).refine((values) => !values.weekStart || !values.weekEnd || values.weekEnd >= values.weekStart, {
  message: "Week end must be on or after week start.",
  path: ["weekEnd"],
})

type ReportFormValues = z.infer<typeof reportFormSchema>

type Editor = { mode: "create" } | { mode: "edit"; report: Report }

function ReportStatusChip({ status }: { status: ReportStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {REPORT_STATUS_LABELS[status]}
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

interface ReportSectionProps {
  deploymentId: string
  isActive: boolean
  reloadKey: number
  onRecordsChanged: () => void
}

/** Weekly accomplishment reports for the selected placement. */
export function ReportSection({ deploymentId, isActive, reloadKey, onRecordsChanged }: ReportSectionProps) {
  const [reports, setReports] = useState<Report[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [viewTarget, setViewTarget] = useState<Report | null>(null)
  const [busy, setBusy] = useState(false)

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: { weekStart: "", weekEnd: "", activities: "" },
  })
  const { isSubmitting } = form.formState

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await reportService.list({ deploymentId })
        if (cancelled) return
        if (response.status !== "success") {
          setReports([])
          setError(response.message || "Could not load your reports.")
          return
        }
        setReports(
          (response.data?.reports ?? [])
            .slice()
            .sort((a, b) => b.weekStart.localeCompare(a.weekStart)),
        )
      } catch (caught) {
        if (cancelled) return
        setReports([])
        setError(errorMessage(caught, "Could not load your reports."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [deploymentId, reloadKey])

  const openCreate = () => {
    form.reset({ weekStart: "", weekEnd: "", activities: "" })
    setEditor({ mode: "create" })
  }

  const openEdit = (report: Report) => {
    form.reset({
      weekStart: toDateInputValue(report.weekStart),
      weekEnd: toDateInputValue(report.weekEnd),
      activities: report.activities,
    })
    setEditor({ mode: "edit", report })
  }

  const closeEditor = () => {
    if (busy) return
    setEditor(null)
    form.reset()
  }

  const onSubmit = async (values: ReportFormValues) => {
    const current = editor
    if (!current) return

    const weekStart = toIsoDate(values.weekStart)
    const weekEnd = toIsoDate(values.weekEnd)
    if (!weekStart || !weekEnd) {
      toast.error("Enter valid week dates.")
      return
    }

    setBusy(true)
    try {
      let response
      if (current.mode === "create") {
        response = await reportService.create({ deploymentId, weekStart, weekEnd, activities: values.activities.trim() })
      } else {
        response = await reportService.update(current.report.id, { weekStart, weekEnd, activities: values.activities.trim() })
      }

      if (response.status === "success") {
        toast.success(response.message || (current.mode === "create" ? "Report submitted" : "Report resubmitted"))
        setEditor(null)
        onRecordsChanged()
        return
      }

      toast.error(response.message || "Could not save this report.")
      if (response.code === 409 || response.code === 404) {
        setEditor(null)
        onRecordsChanged()
      }
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not save this report."))
      const status = errorStatus(caught)
      if (status === 409 || status === 404) {
        setEditor(null)
        onRecordsChanged()
      }
    } finally {
      setBusy(false)
    }
  }

  const formBusy = busy || isSubmitting

  return (
    <section aria-labelledby="reports-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="reports-heading" className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Weekly reports</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--cpc-slate)]">Submit your activities each week and read your supervisor&apos;s feedback.</p>
        </div>
        {isActive ? (
          <Button type="button" onClick={openCreate} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
            <Plus aria-hidden="true" />
            New report
          </Button>
        ) : null}
      </div>

      {!isLoading && !error ? (
        <p className="text-xs text-[var(--cpc-slate)]">{count(reports.length)} {reports.length === 1 ? "report" : "reports"} submitted</p>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-10 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-base font-semibold text-[var(--cpc-navy)]">Couldn&apos;t load reports</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cpc-slate)]">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRecordsChanged} className="mt-5 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
            Try again
          </Button>
        </div>
      ) : isLoading ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <div key={row} className="rounded-xl border border-[var(--border)] bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <Skeleton className="h-5 w-52" />
                <Skeleton className="h-6 w-24 rounded-md" />
              </div>
              <Skeleton className="mt-4 h-3 w-28" />
              <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
              <Skeleton className="mt-2 h-4 w-3/4 max-w-xl" />
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-10 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-base font-semibold text-[var(--cpc-navy)]">No reports submitted yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {isActive ? "Write your first weekly report once you have activities to share." : "There are no reports for this placement."}
          </p>
          {isActive ? (
            <Button type="button" variant="outline" size="sm" onClick={openCreate} className="mt-5 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
              New report
            </Button>
          ) : null}
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => {
            const canEdit = isActive && (report.status === "PENDING" || report.status === "REVISION_REQUESTED")
            return (
              <li key={report.id} className="rounded-xl border border-[var(--border)] bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif text-base font-semibold text-[var(--cpc-navy)]">
                      {formatShortDate(report.weekStart)} – {formatShortDate(report.weekEnd)}
                    </p>
                    <p className="mt-1 text-xs text-[var(--cpc-slate)]">Submitted {formatShortDate(report.submittedAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ReportStatusChip status={report.status} />
                    <Button type="button" variant="outline" size="sm" onClick={() => setViewTarget(report)} className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
                      View
                    </Button>
                    {canEdit ? (
                      <Button type="button" variant="outline" size="sm" onClick={() => openEdit(report)} className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                    ) : null}
                  </div>
                </div>
                <div className="mt-4 border-t border-[var(--border)] pt-4">
                  <p className="text-xs font-medium text-[var(--cpc-slate)]">Activities</p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">{report.activities}</p>
                </div>
                {report.feedback?.trim() ? (
                  <div className="mt-4 rounded-lg border border-[var(--border)] border-l-2 border-l-[var(--cpc-crimson)] bg-[var(--cpc-parchment)]/50 px-4 py-3">
                    <p className="text-xs font-medium text-[var(--cpc-slate)]">Supervisor feedback</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">{report.feedback}</p>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={editor !== null} onOpenChange={(open) => { if (!open) closeEditor() }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {editor?.mode === "edit" ? "Edit weekly report" : "New weekly report"}
            </DialogTitle>
            <DialogDescription>
              {editor?.mode === "edit"
                ? "Editing resubmits the report as pending and clears the previous feedback."
                : "Summarise the work you accomplished during the week."}
            </DialogDescription>
          </DialogHeader>

          <form id="report-form" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="weekStart"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor="report-week-start">Week start</FieldLabel>
                      <Input id="report-week-start" type="date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-invalid={fieldState.invalid} className="h-10 data-[size=default]:h-10" />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  name="weekEnd"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor="report-week-end">Week end</FieldLabel>
                      <Input id="report-week-end" type="date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-invalid={fieldState.invalid} className="h-10 data-[size=default]:h-10" />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
              <Controller
                name="activities"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="report-activities">Activities</FieldLabel>
                    <Textarea id="report-activities" rows={7} maxLength={5000} placeholder="Describe the tasks, work, and learnings for this week." value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                    <p className="text-xs text-[var(--cpc-slate)]">At least 10 characters. Maximum 5000.</p>
                  </Field>
                )}
              />
            </FieldGroup>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={formBusy} onClick={closeEditor}>
              Cancel
            </Button>
            <Button type="submit" form="report-form" disabled={formBusy} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
              {formBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {editor?.mode === "edit" ? "Resubmit report" : "Submit report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewTarget !== null} onOpenChange={(open) => { if (!open) setViewTarget(null) }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Report details</DialogTitle>
            <DialogDescription>The complete submission and any supervisor feedback.</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4 sm:grid-cols-2">
            <Detail label="Week">
              {viewTarget ? `${formatShortDate(viewTarget.weekStart)} – ${formatShortDate(viewTarget.weekEnd)}` : "—"}
            </Detail>
            <Detail label="Submitted">{formatShortDate(viewTarget?.submittedAt)}</Detail>
            <div className="sm:col-span-2">
              {viewTarget ? <ReportStatusChip status={viewTarget.status} /> : null}
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--cpc-slate)]">Activities</dt>
              <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">{viewTarget?.activities}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[var(--cpc-slate)]">Supervisor feedback</dt>
              <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">
                {viewTarget?.feedback?.trim() || "No feedback recorded."}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <Detail label="Reviewed">{formatShortDate(viewTarget?.reviewedAt)}</Detail>
            </div>
          </dl>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewTarget(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
