"use client"

import { useEffect, useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Inbox, LoaderCircle, Plus, RotateCw, TriangleAlert } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"
import { errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { deploymentService, type Deployment, type DeploymentStatus } from "@/services/deployment.service"
import { createEvaluationInputSchema, evaluationService, type CreateEvaluationInput, type Evaluation, type EvaluationStatus } from "@/services/evaluation.service"

const LOADING_ROWS = [0, 1, 2, 3] as const

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "REVIEWED", label: "Reviewed" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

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

type ScoreField = "workPerformance" | "communication" | "professionalism" | "teamwork" | "punctuality"

const SCORE_FIELDS: { name: ScoreField; label: string }[] = [
  { name: "workPerformance", label: "Work performance" },
  { name: "communication", label: "Communication" },
  { name: "professionalism", label: "Professionalism" },
  { name: "teamwork", label: "Teamwork" },
  { name: "punctuality", label: "Punctuality" },
]

type EvaluationFormInput = z.input<typeof createEvaluationInputSchema>
type EvaluationFormOutput = z.output<typeof createEvaluationInputSchema>
type EditorState = { mode: "create" } | { mode: "edit"; evaluation: Evaluation }

const DEFAULT_VALUES: EvaluationFormInput = {
  deploymentId: "",
  workPerformance: 3,
  communication: 3,
  professionalism: 3,
  teamwork: 3,
  punctuality: 3,
  strengths: "",
  improvements: "",
  comments: "",
}

function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

function ratingLabel(rating: number): string {
  const value = Number(rating)
  return Number.isFinite(value) ? `${value.toFixed(1)} / 5` : "—"
}

function isEvaluableStatus(status: DeploymentStatus): boolean {
  return status === "DEPLOYED" || status === "IN_PROGRESS" || status === "COMPLETED"
}

function shouldRefresh(error: unknown): boolean {
  const status = errorStatus(error)
  return status === 409 || status === 404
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

/** Supervisor evaluation register with creation, editing, and read-only views. */
export function Evaluations() {
  const [status, setStatus] = useState<StatusFilter>("ALL")
  const [evaluations, setEvaluations] = useState<Evaluation[]>([])
  const [deployments, setDeployments] = useState<Deployment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [viewTarget, setViewTarget] = useState<Evaluation | null>(null)

  const form = useForm<EvaluationFormInput, unknown, EvaluationFormOutput>({
    resolver: zodResolver(createEvaluationInputSchema),
    defaultValues: DEFAULT_VALUES,
  })
  const { errors, isSubmitting } = form.formState

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const [evaluationResponse, deploymentResponse] = await Promise.all([
          evaluationService.list(status === "ALL" ? undefined : { status }),
          deploymentService.list(),
        ])
        if (cancelled) return

        const failure = evaluationResponse.status !== "success"
          ? evaluationResponse.message
          : deploymentResponse.status !== "success"
            ? deploymentResponse.message
            : null
        if (failure) {
          setEvaluations([])
          setDeployments([])
          setError(failure || "Could not load evaluations.")
          return
        }

        setEvaluations(
          (evaluationResponse.data?.evaluations ?? []).slice().sort((a, b) => {
            return new Date(b.submittedAt ?? b.createdAt).getTime() - new Date(a.submittedAt ?? a.createdAt).getTime()
          }),
        )
        setDeployments(deploymentResponse.data?.deployments ?? [])
      } catch (caught) {
        if (cancelled) return
        setEvaluations([])
        setDeployments([])
        setError(errorMessage(caught, "Could not load evaluations."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [status, reloadKey])

  const deploymentOptions = deployments.filter((deployment) => {
    if (editor?.mode === "edit" && deployment.id === editor.evaluation.deploymentId) return true
    if (!isEvaluableStatus(deployment.status)) return false
    return !evaluations.some((evaluation) => evaluation.deploymentId === deployment.id)
  })
  const deploymentItems = deploymentOptions.map((deployment) => ({
    value: deployment.id,
    label: `${fullName(deployment.studentProfile.user)} — ${deployment.internship.title}`,
  }))
  const editorBusy = isSubmitting || (editor?.mode === "edit" && busyId === editor.evaluation.id ? true : false)

  const handleStatusChange = (value: string | null) => {
    const next = STATUS_FILTERS.find((filter) => filter.value === value)
    setStatus(next ? next.value : "ALL")
  }

  const openCreate = () => {
    form.reset(DEFAULT_VALUES)
    setEditor({ mode: "create" })
  }

  const openEdit = (evaluation: Evaluation) => {
    form.reset({
      deploymentId: evaluation.deploymentId,
      workPerformance: evaluation.workPerformance,
      communication: evaluation.communication,
      professionalism: evaluation.professionalism,
      teamwork: evaluation.teamwork,
      punctuality: evaluation.punctuality,
      strengths: evaluation.strengths ?? "",
      improvements: evaluation.improvements ?? "",
      comments: evaluation.comments ?? "",
    })
    setEditor({ mode: "edit", evaluation })
  }

  const closeEditor = () => {
    setEditor(null)
    form.reset()
  }

  const onSubmit = async (values: EvaluationFormOutput) => {
    if (!editor) return
    const isEdit = editor.mode === "edit"
    const targetId = isEdit ? editor.evaluation.id : "create"

    setBusyId(targetId)
    try {
      if (editor.mode === "create") {
        const payload: CreateEvaluationInput = {
          deploymentId: values.deploymentId,
          workPerformance: values.workPerformance,
          communication: values.communication,
          professionalism: values.professionalism,
          teamwork: values.teamwork,
          punctuality: values.punctuality,
          strengths: values.strengths?.trim() || undefined,
          improvements: values.improvements?.trim() || undefined,
          comments: values.comments?.trim() || undefined,
        }
        const response = await evaluationService.create(payload)
        if (response.status === "success" && response.data?.evaluation) {
          toast.success(response.message || "Evaluation created")
          closeEditor()
          setReloadKey((key) => key + 1)
          return
        }
        toast.error(response.message || "Could not create the evaluation.")
        if (response.code === 409 || response.code === 404) {
          closeEditor()
          setReloadKey((key) => key + 1)
        }
        return
      }

      const updated = await evaluationService.update(editor.evaluation.id, {
        workPerformance: values.workPerformance,
        communication: values.communication,
        professionalism: values.professionalism,
        teamwork: values.teamwork,
        punctuality: values.punctuality,
        strengths: values.strengths?.trim() || undefined,
        improvements: values.improvements?.trim() || undefined,
        comments: values.comments?.trim() || undefined,
      })
      if (updated.status === "success" && updated.data?.evaluation) {
        const record = updated.data.evaluation
        setEvaluations((current) => current.map((evaluation) => evaluation.id === record.id ? record : evaluation))
        toast.success(updated.message || "Evaluation updated")
        closeEditor()
        return
      }
      toast.error(updated.message || "Could not update the evaluation.")
      if (updated.code === 409 || updated.code === 404) {
        closeEditor()
        setReloadKey((key) => key + 1)
      }
    } catch (caught) {
      toast.error(errorMessage(caught, isEdit ? "Could not update the evaluation." : "Could not create the evaluation."))
      if (shouldRefresh(caught)) {
        closeEditor()
        setReloadKey((key) => key + 1)
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Company Supervisor</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Evaluations
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Record and submit performance evaluations for the interns placed at your company.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4 self-start">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={isLoading || busyId !== null}
            className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
            {isLoading ? "Refreshing…" : "Refresh"}
          </Button>
          <Button type="button" size="sm" onClick={openCreate} disabled={busyId !== null} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
            <Plus aria-hidden="true" />
            New evaluation
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Select items={STATUS_FILTERS} value={status} onValueChange={handleStatusChange}>
          <SelectTrigger aria-label="Filter evaluations by status" className="h-9 w-48 data-[size=default]:h-9">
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
            {evaluations.length} {evaluations.length === 1 ? "evaluation" : "evaluations"} shown
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load evaluations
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
      ) : !isLoading && evaluations.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No evaluations yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Create an evaluation for an intern assigned to your company, or choose a different status filter.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="mt-6 bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
          >
            <Plus aria-hidden="true" />
            Create evaluation
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[64rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Internship</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Overall rating</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Status</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Submitted</TableHead>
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
                    <TableCell className="py-4"><div className="h-4 w-20 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-6 w-24 rounded-md bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-28 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4">
                      <div className="ml-auto h-7 w-16 rounded-md bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                evaluations.map((evaluation) => (
                  <TableRow key={evaluation.id}>
                    <TableCell className="whitespace-normal">
                      <span className="block font-medium text-[var(--cpc-navy)]">
                        {fullName(evaluation.deployment.studentProfile.user)}
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                        {evaluation.deployment.studentProfile.studentNumber}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <span className="block text-sm text-[var(--cpc-navy)]">{evaluation.deployment.internship.title}</span>
                      <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{evaluation.deployment.company.name}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm font-medium text-[var(--cpc-navy)]">
                      {ratingLabel(evaluation.overallRating)}
                    </TableCell>
                    <TableCell><EvaluationStatusChip status={evaluation.status} /></TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                      {formatDate(evaluation.submittedAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end whitespace-nowrap">
                        {evaluation.status === "SUBMITTED" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busyId !== null}
                            onClick={() => openEdit(evaluation)}
                            className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                          >
                            Edit
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setViewTarget(evaluation)}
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

      <Dialog open={editor !== null} onOpenChange={(open) => { if (!open && busyId === null) closeEditor() }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {editor?.mode === "edit" ? "Edit evaluation" : "New evaluation"}
            </DialogTitle>
            <DialogDescription>
              {editor?.mode === "edit"
                ? "Update the scores and notes for this evaluation. The placement cannot be changed."
                : "Choose an eligible placement and rate the intern across five areas."}
            </DialogDescription>
          </DialogHeader>

          {editor?.mode === "create" && deploymentOptions.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-8 text-center">
              <Inbox className="mx-auto h-5 w-5 text-[var(--cpc-slate)]" aria-hidden="true" />
              <p className="mt-3 font-medium text-[var(--cpc-navy)]">No eligible deployments</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--cpc-slate)]">
                Accept an active placement before creating an evaluation. Each deployment can only have one evaluation.
              </p>
            </div>
          ) : (
            <form id="evaluation-form" onSubmit={form.handleSubmit(onSubmit)}>
              <FieldGroup>
                <Controller
                  name="deploymentId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor="evaluation-deployment">Deployment</FieldLabel>
                      <Select
                        items={deploymentItems}
                        value={field.value || null}
                        onValueChange={(value) => field.onChange(value ?? "")}
                        disabled={editor?.mode === "edit"}
                      >
                        <SelectTrigger id="evaluation-deployment" aria-invalid={fieldState.invalid} className="h-11 w-full data-[size=default]:h-11">
                          <SelectValue placeholder="Select a deployment" />
                        </SelectTrigger>
                        <SelectContent>
                          {deploymentOptions.map((deployment) => (
                            <SelectItem key={deployment.id} value={deployment.id}>
                              <span className="flex flex-col gap-0.5">
                                <span className="font-medium">{fullName(deployment.studentProfile.user)} — {deployment.studentProfile.studentNumber}</span>
                                <span className="text-xs text-[var(--cpc-slate)]">{deployment.internship.title} — {deployment.company.name}</span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  {SCORE_FIELDS.map((scoreField) => (
                    <Field key={scoreField.name}>
                      <FieldLabel htmlFor={`evaluation-${scoreField.name}`}>{scoreField.label}</FieldLabel>
                      <Input
                        id={`evaluation-${scoreField.name}`}
                        type="number"
                        min={1}
                        max={5}
                        step={1}
                        className="h-11 px-3.5"
                        aria-invalid={!!errors[scoreField.name]}
                        {...form.register(scoreField.name)}
                      />
                      <FieldError errors={[errors[scoreField.name]]} />
                    </Field>
                  ))}
                </div>

                <Field>
                  <FieldLabel htmlFor="evaluation-strengths">Strengths (optional)</FieldLabel>
                  <Textarea id="evaluation-strengths" rows={3} maxLength={1000} placeholder="What did the intern do well?" aria-invalid={!!errors.strengths} {...form.register("strengths")} />
                  <FieldError errors={[errors.strengths]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="evaluation-improvements">Areas for improvement (optional)</FieldLabel>
                  <Textarea id="evaluation-improvements" rows={3} maxLength={1000} placeholder="Where can the intern grow?" aria-invalid={!!errors.improvements} {...form.register("improvements")} />
                  <FieldError errors={[errors.improvements]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="evaluation-comments">Additional comments (optional)</FieldLabel>
                  <Textarea id="evaluation-comments" rows={3} maxLength={1000} placeholder="Any other notes about this evaluation." aria-invalid={!!errors.comments} {...form.register("comments")} />
                  <FieldError errors={[errors.comments]} />
                </Field>
              </FieldGroup>
            </form>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={editorBusy} onClick={closeEditor}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="evaluation-form"
              disabled={editorBusy || (editor?.mode === "create" && deploymentOptions.length === 0)}
              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
            >
              {editorBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {editor?.mode === "edit" ? "Save changes" : "Create evaluation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewTarget !== null} onOpenChange={(open) => { if (!open) setViewTarget(null) }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Evaluation details
            </DialogTitle>
            <DialogDescription>This evaluation is read-only.</DialogDescription>
          </DialogHeader>

          <dl className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4 sm:grid-cols-2">
            <Detail label="Student">{viewTarget ? fullName(viewTarget.deployment.studentProfile.user) : "—"}</Detail>
            <Detail label="Student number">{viewTarget?.deployment.studentProfile.studentNumber ?? "—"}</Detail>
            <Detail label="Internship">{viewTarget?.deployment.internship.title ?? "—"}</Detail>
            <Detail label="Company">{viewTarget?.deployment.company.name ?? "—"}</Detail>
            <Detail label="Overall rating">{viewTarget ? ratingLabel(viewTarget.overallRating) : "—"}</Detail>
            <Detail label="Submitted">{formatDate(viewTarget?.submittedAt)}</Detail>
            {viewTarget ? (
              <div className="sm:col-span-2">
                <EvaluationStatusChip status={viewTarget.status} />
              </div>
            ) : null}
          </dl>

          <div className="grid gap-3 sm:grid-cols-2">
            {SCORE_FIELDS.map((scoreField) => (
              <div key={scoreField.name} className="rounded-lg border border-[var(--border)] bg-card px-3 py-2">
                <p className="text-xs text-[var(--cpc-slate)]">{scoreField.label}</p>
                <p className="mt-1 font-medium text-[var(--cpc-navy)]">{viewTarget ? `${viewTarget[scoreField.name]} / 5` : "—"}</p>
              </div>
            ))}
          </div>

          <dl className="grid gap-4 border-t border-[var(--border)] pt-4">
            <Detail label="Strengths">{viewTarget?.strengths?.trim() || "None recorded."}</Detail>
            <Detail label="Areas for improvement">{viewTarget?.improvements?.trim() || "None recorded."}</Detail>
            <Detail label="Additional comments">{viewTarget?.comments?.trim() || "None recorded."}</Detail>
            <Detail label="Reviewed">{formatDate(viewTarget?.reviewedAt)}</Detail>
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
