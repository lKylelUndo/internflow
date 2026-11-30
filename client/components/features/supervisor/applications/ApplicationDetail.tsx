"use client"

import { useEffect, useState } from "react"
import { ArrowLeft, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { ApplicationStatusBadge, STATUS_LABELS, errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { applicationService, type Application, type ReviewApplicationInput } from "@/services/application.service"

type ReviewDecision = "APPROVED" | "REJECTED"

function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

function shouldRefresh(error: unknown): boolean {
  const status = errorStatus(error)
  return status === 409 || status === 404
}

function reviewErrorMessage(error: unknown, fallback: string): string {
  const status = errorStatus(error)
  if (status === 409) return "This application was already reviewed. The latest record has been loaded."
  if (status === 404) return "This application could not be found."
  return errorMessage(error, fallback)
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-[var(--cpc-slate)]">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-[var(--cpc-navy)]">{value}</dd>
    </div>
  )
}

/** Single application for a company supervisor, with approve and reject actions. */
export function ApplicationDetail({ applicationId }: { applicationId: string }) {
  const [application, setApplication] = useState<Application | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState("")
  const [rejectError, setRejectError] = useState<string | null>(null)
  const [busyDecision, setBusyDecision] = useState<ReviewDecision | null>(null)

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

  const submitReview = async (decision: ReviewDecision) => {
    const input: ReviewApplicationInput = decision === "APPROVED"
      ? { status: "APPROVED" }
      : { status: "REJECTED", rejectionReason: rejectionReason.trim() }

    setBusyDecision(decision)
    try {
      const response = await applicationService.review(applicationId, input)
      if (response.status === "success" && response.data?.application) {
        setApplication(response.data.application)
        setApproveOpen(false)
        setRejectOpen(false)
        setRejectError(null)
        toast.success(response.message || (decision === "APPROVED" ? "Application approved" : "Application rejected"))
        return
      }
      toast.error(response.message || "Could not review the application.")
      if (response.code === 409 || response.code === 404) setReloadKey((key) => key + 1)
    } catch (caught) {
      toast.error(reviewErrorMessage(caught, "Could not review the application."))
      if (shouldRefresh(caught)) setReloadKey((key) => key + 1)
    } finally {
      setBusyDecision(null)
    }
  }

  const handleReject = () => {
    const reason = rejectionReason.trim()
    if (reason.length < 3 || reason.length > 500) {
      setRejectError("Enter a reason between 3 and 500 characters.")
      return
    }
    setRejectError(null)
    void submitReview("REJECTED")
  }

  const closeReject = () => {
    setRejectOpen(false)
    setRejectError(null)
    setRejectionReason("")
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Company Supervisor</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Application review
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Read the applicant&apos;s details and record your decision for this placement.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4 self-start">
          <Link
            href="/supervisor/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cpc-navy)] transition-colors hover:text-[var(--cpc-crimson)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to applications
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={isLoading || busyDecision !== null}
            className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
            {isLoading ? "Refreshing…" : "Refresh"}
          </Button>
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
              <Button type="button" variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)} className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
                Try again
              </Button>
            )}
            <Link
              href="/supervisor/applications"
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
        <div className="space-y-6" role="status" aria-label="Loading application">
          <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-6">
            <div className="h-3 w-20 rounded bg-[var(--muted)]" />
            <div className="mt-3 h-7 w-64 max-w-full rounded bg-[var(--muted)]" />
            <div className="mt-8 grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="space-y-2">
                  <div className="h-3 w-20 rounded bg-[var(--muted)]" />
                  <div className="h-4 w-36 rounded bg-[var(--muted)]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <section aria-label="Application record" className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
            <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--cpc-slate)]">Applicant</p>
                <h2 className="mt-1 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                  {fullName(application.studentProfile.user)}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--cpc-slate)]">
                  <span>{application.studentProfile.studentNumber}</span>
                  <span>Year {application.studentProfile.yearLevel}</span>
                </p>
              </div>
              <ApplicationStatusBadge status={application.status} />
            </div>
            <dl className="border-t border-[var(--border)] sm:grid sm:grid-cols-2">
              <DetailItem label="Internship" value={application.internship.title} />
              <DetailItem label="Company" value={application.internship.company.name} />
              <DetailItem label="Submitted" value={formatDate(application.createdAt)} />
              <DetailItem label="Decision" value={STATUS_LABELS[application.status]} />
            </dl>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section aria-label="Student details" className="rounded-xl border border-[var(--border)] bg-card px-6 py-5">
              <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Student</h2>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <DetailItem label="Name" value={fullName(application.studentProfile.user)} />
                <DetailItem label="Student number" value={application.studentProfile.studentNumber} />
                <DetailItem label="Year level" value={`Year ${application.studentProfile.yearLevel}`} />
                <DetailItem label="Email" value={application.studentProfile.user.email} />
              </dl>
            </section>

            <section aria-label="Internship details" className="rounded-xl border border-[var(--border)] bg-card px-6 py-5">
              <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Internship</h2>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <DetailItem label="Title" value={application.internship.title} />
                <DetailItem label="Company" value={application.internship.company.name} />
              </dl>
            </section>
          </div>

          <section aria-label="Cover letter" className="rounded-xl border border-[var(--border)] bg-card px-6 py-5">
            <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Cover letter</h2>
            {application.coverLetter ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-slate)]">
                {application.coverLetter}
              </p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">No cover letter provided.</p>
            )}
          </section>

          <section aria-label="Review record" className="rounded-xl border border-[var(--border)] bg-[var(--cpc-parchment)] px-6 py-5">
            <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Review record</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <DetailItem label="Submitted" value={formatDate(application.createdAt)} />
              <DetailItem label="Reviewed" value={application.reviewedAt ? formatDate(application.reviewedAt) : "Not yet reviewed"} />
            </dl>
            {application.status === "REJECTED" ? (
              <div className="mt-5 border-t border-[var(--border)] pt-5">
                <p className="text-xs font-medium text-[var(--cpc-slate)]">Decision reason</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--cpc-navy)]">
                  {application.rejectionReason || "No reason was recorded with this decision."}
                </p>
              </div>
            ) : null}
          </section>

          {application.status === "PENDING" ? (
            <section aria-label="Review application" className="rounded-xl border border-[var(--border)] bg-card px-6 py-5">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="min-w-0">
                  <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                    Review application
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--cpc-slate)]">
                    Approve this application, or record a reason for not approving it. Your decision is final.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyDecision !== null}
                    onClick={() => setRejectOpen(true)}
                    className="border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
                  >
                    Reject
                  </Button>
                  <Button
                    type="button"
                    disabled={busyDecision !== null}
                    onClick={() => setApproveOpen(true)}
                    className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                  >
                    Approve
                  </Button>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      )}

      <Dialog open={approveOpen} onOpenChange={(open) => { if (!open && busyDecision === null) setApproveOpen(false) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Approve application
            </DialogTitle>
            <DialogDescription>
              {application
                ? `Approve the application from ${fullName(application.studentProfile.user)} for ${application.internship.title} at ${application.internship.company.name}.`
                : "Approve this application."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busyDecision !== null} onClick={() => setApproveOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busyDecision !== null}
              onClick={() => void submitReview("APPROVED")}
              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
            >
              {busyDecision === "APPROVED" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              Approve application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={(open) => { if (!open && busyDecision === null) closeReject() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Reject application
            </DialogTitle>
            <DialogDescription>
              {application
                ? `Record why the application from ${fullName(application.studentProfile.user)} for ${application.internship.title} is not approved.`
                : "Record why this application is not approved."}
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="review-rejection-reason">Reason for rejection</FieldLabel>
            <Textarea
              id="review-rejection-reason"
              rows={4}
              minLength={3}
              maxLength={500}
              placeholder="Explain why this application is not approved."
              value={rejectionReason}
              onChange={(event) => {
                setRejectionReason(event.target.value)
                if (rejectError) setRejectError(null)
              }}
              aria-invalid={rejectError !== null}
              disabled={busyDecision !== null}
            />
            <FieldError errors={rejectError ? [{ message: rejectError }] : undefined} />
            <p className="text-xs text-[var(--cpc-slate)]">Between 3 and 500 characters. The student will see this reason.</p>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busyDecision !== null} onClick={closeReject}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busyDecision !== null}
              onClick={handleReject}
              className="border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
            >
              {busyDecision === "REJECTED" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              Reject application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
