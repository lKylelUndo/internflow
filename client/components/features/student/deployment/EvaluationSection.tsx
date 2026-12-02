"use client"

import { useEffect, useState } from "react"
import { Inbox, RotateCw, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { errorMessage, EVALUATION_STATUS_LABELS, formatDate } from "@/components/features/student/deployment/deploymentHelpers"
import { evaluationService, type Evaluation, type EvaluationStatus } from "@/services/evaluation.service"

const STATUS_DOTS: Record<EvaluationStatus, string> = {
  PENDING: "bg-[var(--cpc-slate)]",
  SUBMITTED: "bg-[var(--cpc-gold)]",
  REVIEWED: "bg-[var(--cpc-navy)]",
}

const SCORES: { key: "workPerformance" | "communication" | "professionalism" | "teamwork" | "punctuality"; label: string }[] = [
  { key: "workPerformance", label: "Work performance" },
  { key: "communication", label: "Communication" },
  { key: "professionalism", label: "Professionalism" },
  { key: "teamwork", label: "Teamwork" },
  { key: "punctuality", label: "Punctuality" },
]

function rating(value: number): string {
  return Number.isFinite(value) ? String(value) : "—"
}

function RatingRow({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-sm text-[var(--cpc-navy)]">{label}</dt>
        <dd className="text-sm font-medium tabular-nums text-[var(--cpc-navy)]">{rating(value)} / 5</dd>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className={cn("h-1.5 flex-1 rounded-full", step <= value ? "bg-[var(--cpc-navy)]" : "bg-[var(--muted)]")} />
        ))}
      </div>
    </div>
  )
}

function Note({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs font-medium text-[var(--cpc-slate)]">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">{value?.trim() || "No note recorded."}</p>
    </div>
  )
}

interface EvaluationSectionProps {
  deploymentId: string
  reloadKey: number
}

/** Read-only supervisor assessment for the selected placement. */
export function EvaluationSection({ deploymentId, reloadKey }: EvaluationSectionProps) {
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await evaluationService.list({ deploymentId })
        if (cancelled) return
        if (response.status !== "success") {
          setEvaluation(null)
          setError(response.message || "Could not load your evaluation.")
          return
        }
        const submitted = (response.data?.evaluations ?? [])
          .filter((item) => item.submittedAt !== null)
          .sort((a, b) => {
            const statusDiff = Number(b.status === "REVIEWED") - Number(a.status === "REVIEWED")
            if (statusDiff !== 0) return statusDiff
            return new Date(b.submittedAt as string).getTime() - new Date(a.submittedAt as string).getTime()
          })
        setEvaluation(submitted[0] ?? null)
      } catch (caught) {
        if (cancelled) return
        setEvaluation(null)
        setError(errorMessage(caught, "Could not load your evaluation."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [deploymentId, reloadKey, retryKey])

  const retry = () => setRetryKey((key) => key + 1)

  return (
    <section id="evaluation" aria-labelledby="evaluation-heading" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="evaluation-heading" className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Supervisor evaluation</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--cpc-slate)]">Your supervisor&apos;s assessment of your performance on this placement.</p>
        </div>
        {error ? (
          <Button type="button" variant="outline" size="sm" onClick={retry} className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
            <RotateCw aria-hidden="true" />
            Retry
          </Button>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-10 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-base font-semibold text-[var(--cpc-navy)]">Couldn&apos;t load the evaluation</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cpc-slate)]">{error}</p>
        </div>
      ) : isLoading ? (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card" aria-hidden="true">
          <div className="border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-5 py-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-8 w-20" />
          </div>
          <div className="grid gap-6 p-5 sm:grid-cols-2">
            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row}>
                  <div className="flex justify-between">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-10" />
                  </div>
                  <Skeleton className="mt-2 h-1.5 w-full rounded-full" />
                </div>
              ))}
            </div>
            <div className="space-y-4">
              {[0, 1, 2].map((row) => (
                <div key={row}>
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="mt-2 h-4 w-full max-w-sm" />
                  <Skeleton className="mt-2 h-4 w-2/3 max-w-xs" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : !evaluation ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-10 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-base font-semibold text-[var(--cpc-navy)]">Not evaluated yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Your supervisor&apos;s evaluation will appear here once it is submitted. No ratings are shown before then.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
          <div className="flex flex-col gap-3 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div>
              <p className="text-xs font-medium text-[var(--cpc-slate)]">Overall rating</p>
              <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[var(--cpc-navy)]">
                {rating(evaluation.overallRating)} <span className="text-base font-normal text-[var(--cpc-slate)]">/ 5</span>
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium text-[var(--cpc-navy)] sm:self-auto">
              <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[evaluation.status])} aria-hidden="true" />
              {EVALUATION_STATUS_LABELS[evaluation.status]}
            </span>
          </div>
          <div className="grid gap-8 p-5 lg:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold text-[var(--cpc-slate)]">Rating breakdown</h3>
              <dl className="mt-5 space-y-5">
                {SCORES.map((score) => (
                  <RatingRow key={score.key} label={score.label} value={evaluation[score.key]} />
                ))}
              </dl>
            </div>
            <div className="space-y-5">
              <h3 className="text-xs font-semibold text-[var(--cpc-slate)]">Supervisor notes</h3>
              <Note label="Strengths" value={evaluation.strengths} />
              <Note label="Areas to improve" value={evaluation.improvements} />
              <Note label="Additional comments" value={evaluation.comments} />
              <p className="border-t border-[var(--border)] pt-4 text-xs text-[var(--cpc-slate)]">
                Submitted {formatDate(evaluation.submittedAt)}
                {evaluation.reviewedAt ? `. Reviewed ${formatDate(evaluation.reviewedAt)}` : ""}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
