"use client"

import { useEffect, useState } from "react"
import { ArrowLeft, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { applicationService, canWithdrawApplication, type Application } from "@/services/application.service"
import { ApplicationStatusBadge, STATUS_LABELS, errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"

function withdrawErrorMessage(error: unknown): string {
  switch (errorStatus(error)) {
    case 409:
      return "This application can no longer be withdrawn."
    case 403:
      return "You do not have permission to withdraw this application."
    case 404:
      return "This application could not be found."
    default:
      return errorMessage(error, "Could not withdraw the application.")
  }
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-t border-[var(--border)] px-6 py-4 sm:even:border-l">
      <dt className="text-xs font-medium text-[var(--cpc-slate)]">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-[var(--cpc-navy)]">{value}</dd>
    </div>
  )
}

/** Single student application. Withdrawal is only offered while it is pending. */
export function ApplicationDetail({ applicationId }: { applicationId: string }) {
  const [application, setApplication] = useState<Application | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isWithdrawing, setIsWithdrawing] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      setNotFound(false)
      try {
        const response = await applicationService.get(applicationId)
        if (cancelled) return
        if (response.status !== "success" || !response.data?.application) {
          setApplication(null)
          setError(response.message || "Could not load this application.")
          return
        }
        setApplication(response.data.application)
      } catch (caught) {
        if (cancelled) return
        setApplication(null)
        if (errorStatus(caught) === 404) {
          setNotFound(true)
          setError(null)
        } else {
          setError(errorMessage(caught, "Could not load this application."))
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [applicationId, reloadKey])

  const handleWithdraw = async () => {
    setIsWithdrawing(true)
    try {
      const response = await applicationService.withdraw(applicationId)
      if (response.status === "success" && response.data?.application) {
        setApplication(response.data.application)
        setConfirmOpen(false)
        toast.success(response.message || "Application withdrawn")
      } else {
        toast.error(response.message || "Could not withdraw the application.")
      }
    } catch (caught) {
      toast.error(withdrawErrorMessage(caught))
    } finally {
      setIsWithdrawing(false)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Student</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Application detail
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Review the placement you applied for and the decision on your application.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4 self-start">
          <Link
            href="/student/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cpc-navy)] transition-colors hover:text-[var(--cpc-crimson)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to applications
          </Link>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={isLoading || isWithdrawing}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline disabled:opacity-60 disabled:no-underline"
          >
            {isLoading ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isLoading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      {error || notFound ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            {notFound ? "Application not found" : "Couldn't load this application"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {notFound
              ? "This application does not exist or is no longer available to you."
              : (error ?? "Please try again.")}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {notFound ? null : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setReloadKey((key) => key + 1)}
                className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
              >
                Try again
              </Button>
            )}
            <Link
              href="/student/applications"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]",
              )}
            >
              Back to applications
            </Link>
          </div>
        </div>
      ) : isLoading || !application ? (
        <div className="space-y-4" role="status" aria-label="Loading application">
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card p-6">
            <div className="h-6 w-64 max-w-full rounded bg-[var(--muted)]" />
            <div className="mt-3 h-4 w-40 rounded bg-[var(--muted)]" />
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="h-10 border-t border-[var(--border)] pt-4">
                <div className="h-3 w-20 rounded bg-[var(--muted)]" />
                <div className="mt-2 h-4 w-36 rounded bg-[var(--muted)]" />
              </div>
              <div className="h-10 border-t border-[var(--border)] pt-4">
                <div className="h-3 w-20 rounded bg-[var(--muted)]" />
                <div className="mt-2 h-4 w-36 rounded bg-[var(--muted)]" />
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-card p-6">
            <div className="h-4 w-28 rounded bg-[var(--muted)]" />
            <div className="mt-4 h-4 w-full rounded bg-[var(--muted)]" />
            <div className="mt-2 h-4 w-3/4 rounded bg-[var(--muted)]" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <section aria-label="Application record" className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
            <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--cpc-slate)]">Applied for</p>
                <h2 className="mt-1 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                  {application.internship.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--cpc-slate)]">{application.internship.company.name}</p>
              </div>
              <ApplicationStatusBadge status={application.status} />
            </div>
            <dl className="border-t border-[var(--border)] sm:grid sm:grid-cols-2">
              <DetailRow label="Status" value={STATUS_LABELS[application.status]} />
              <DetailRow label="Submitted" value={formatDate(application.createdAt)} />
              <DetailRow label="Reviewed" value={application.reviewedAt ? formatDate(application.reviewedAt) : "Not yet reviewed"} />
              <DetailRow label="Last updated" value={formatDate(application.updatedAt)} />
            </dl>
          </section>

          {application.rejectionReason ? (
            <section aria-label="Decision" className="rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)] px-6 py-5">
              <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                Reviewer feedback
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-slate)]">
                {application.rejectionReason}
              </p>
            </section>
          ) : null}

          <section aria-label="Cover letter" className="rounded-xl border border-[var(--border)] bg-card px-6 py-5">
            <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Cover letter
            </h2>
            {application.coverLetter ? (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-slate)]">
                {application.coverLetter}
              </p>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-[var(--cpc-slate)]">
                No cover letter was submitted with this application.
              </p>
            )}
          </section>

          {canWithdrawApplication(application.status) ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-card px-6 py-5">
              <p className="text-sm leading-relaxed text-[var(--cpc-slate)]">
                No longer interested? You can withdraw this application while it is still pending.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmOpen(true)}
                disabled={isWithdrawing}
                className="border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
              >
                Withdraw application
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={(open) => { if (!open && !isWithdrawing) setConfirmOpen(false) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Withdraw application
            </DialogTitle>
            <DialogDescription>
              {application
                ? `Withdraw your application for ${application.internship.title} at ${application.internship.company.name}. This cannot be undone.`
                : "Withdraw this application. This cannot be undone."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isWithdrawing} onClick={() => setConfirmOpen(false)}>
              Keep application
            </Button>
            <Button
              type="button"
              disabled={isWithdrawing}
              onClick={() => void handleWithdraw()}
              className="bg-[var(--cpc-crimson)] text-[var(--cpc-crimson-foreground)] hover:bg-[var(--cpc-crimson)]/90"
            >
              {isWithdrawing ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              Withdraw application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
