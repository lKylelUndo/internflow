"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeft, ArrowUpRight, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { InternshipDetailSkeleton } from "@/components/features/student/internships/InternshipSkeletons"
import { APPLICATION_STATUS_LABELS, applicationStatusCopy, backendErrorPayload, errorStatus, formatDeadline, humanizeStatus, settledFailureMessage, type BackendErrorPayload } from "@/components/features/student/internships/internshipHelpers"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { useAuthContext } from "@/context/AuthContext"
import { cn } from "@/lib/utils"
import { applicationService, createApplicationInputSchema, type Application, type CreateApplicationInput } from "@/services/application.service"
import { internshipService, type Internship } from "@/services/internship.service"

const APPLY_FALLBACK = "Could not submit your application."

/** Placement detail with a single apply/resubmit flow guarded by eligibility. */
export function InternshipDetail({ internshipId }: { internshipId: string }) {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuthContext()
  const [internship, setInternship] = useState<Internship | null>(null)
  const [application, setApplication] = useState<Application | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [applicationError, setApplicationError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [applyOpen, setApplyOpen] = useState(false)

  const form = useForm<CreateApplicationInput>({
    resolver: zodResolver(createApplicationInputSchema),
    defaultValues: { internshipId, coverLetter: "" },
  })
  const { errors, isSubmitting } = form.formState

  const profile = user?.studentProfile ?? null
  const isEligible = profile?.eligibilityStatus === "ELIGIBLE"
  const withdrawn = application?.status === "WITHDRAWN"
  const hasExistingApplication = application !== null && !withdrawn

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      setApplicationError(null)

      const [internshipResult, applicationResult] = await Promise.allSettled([
        internshipService.getStudentInternship(internshipId),
        applicationService.list(),
      ])
      if (cancelled) return

      const internshipFailure = settledFailureMessage(internshipResult, "Could not load this internship.")
      if (internshipFailure) {
        setInternship(null)
        setError(internshipFailure)
      } else if (internshipResult.status === "fulfilled" && internshipResult.value.status === "success") {
        const loaded = internshipResult.value.data?.internship ?? null
        setInternship(loaded)
        if (!loaded) setError("This internship is no longer available.")
      }

      const applicationsFailure = settledFailureMessage(applicationResult, "Could not check your applications.")
      if (applicationsFailure) {
        setApplication(null)
        setApplicationError(applicationsFailure)
      } else if (applicationResult.status === "fulfilled" && applicationResult.value.status === "success") {
        const matches = (applicationResult.value.data?.applications ?? [])
          .filter((item) => item.internshipId === internshipId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        setApplication(matches[0] ?? null)
      }

      setIsLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [internshipId, reloadKey])

  const canApply = Boolean(
    internship &&
      internship.isOpen &&
      !hasExistingApplication &&
      !applicationError &&
      !authLoading &&
      !isLoading &&
      isEligible,
  )

  const openApply = () => {
    form.clearErrors("coverLetter")
    setApplyOpen(true)
  }

  const closeApply = () => {
    setApplyOpen(false)
    form.reset({ internshipId, coverLetter: "" })
  }

  const reportFailure = (payload: BackendErrorPayload | null, status: number | null) => {
    const fieldError = payload?.errors?.find((entry) => entry.path.split(".").pop() === "coverLetter")
    const pathError = payload?.path?.split(".").pop() === "coverLetter" ? payload.message : null
    const coverLetterMessage = fieldError?.message ?? pathError
    if (coverLetterMessage?.trim()) {
      form.setError("coverLetter", { type: "server", message: coverLetterMessage })
      return
    }
    if (status === 409) {
      toast.error("You already have an application for this internship. Check your applications for its status.")
      return
    }
    if (status === 403) {
      toast.error("You are not eligible to apply yet. Contact the internship office if you think this is a mistake.")
      return
    }
    toast.error(payload?.message?.trim() || APPLY_FALLBACK)
  }

  const onSubmit = async (values: CreateApplicationInput) => {
    if (!canApply) return
    const coverLetter = values.coverLetter?.trim()
    const payload: CreateApplicationInput = {
      internshipId: values.internshipId || internshipId,
      ...(coverLetter ? { coverLetter } : {}),
    }

    try {
      const response = await applicationService.create(payload)
      if (response.status === "success" && response.data?.application) {
        toast.success(response.message || "Application submitted")
        closeApply()
        router.push(`/student/applications/${response.data.application.id}`)
        return
      }
      reportFailure(response ?? null, typeof response?.code === "number" ? response.code : null)
    } catch (caught) {
      reportFailure(backendErrorPayload(caught), errorStatus(caught))
    }
  }

  if (authLoading || isLoading) {
    return <InternshipDetailSkeleton />
  }

  return (
    <div className="space-y-8">
      <Link href="/student/internships" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--cpc-navy)] transition-colors hover:text-[var(--cpc-crimson)]">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All internships
      </Link>

      {error || !internship ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load this internship
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {error || "This internship is no longer available."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)} className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
              Try again
            </Button>
            <Link
              href="/student/internships"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
              )}
            >
              Browse internships
            </Link>
          </div>
        </div>
      ) : (
        <>
          <header>
            <div className="h-px w-16 bg-[var(--cpc-gold)]" />
            <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">{internship.company.name}</p>
            <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
              {internship.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
              Review the placement details below before submitting your application.
            </p>
          </header>

          {!internship.isOpen ? (
            <div className="rounded-xl border border-[var(--cpc-gold-line)] bg-[var(--cpc-parchment)] px-5 py-3 text-sm text-[var(--cpc-parchment-foreground)]">
              This placement is closed to new applications.
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-12">
            <section aria-label="Placement description" className="rounded-xl border border-[var(--border)] bg-card lg:col-span-7">
              <div className="border-b border-[var(--border)] px-6 py-5">
                <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                  About the placement
                </h2>
              </div>
              <div className="px-6 py-6">
                <p className="whitespace-pre-line text-base leading-relaxed text-[var(--cpc-slate)]">
                  {internship.description}
                </p>
              </div>
            </section>

            <aside aria-label="Placement details" className="rounded-xl border border-[var(--border)] bg-card lg:col-span-5">
              <div className="border-b border-[var(--border)] px-6 py-5">
                <h2 className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                  Placement details
                </h2>
              </div>
              <dl className="px-6 py-2">
                <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] py-3">
                  <dt className="text-xs font-medium text-[var(--cpc-slate)]">Company</dt>
                  <dd className="text-right text-sm font-medium text-[var(--cpc-navy)]">{internship.company.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] py-3">
                  <dt className="text-xs font-medium text-[var(--cpc-slate)]">Deadline</dt>
                  <dd className="text-right text-sm font-medium text-[var(--cpc-navy)]">{formatDeadline(internship.deadline)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] py-3">
                  <dt className="text-xs font-medium text-[var(--cpc-slate)]">Slots</dt>
                  <dd className="text-right text-sm font-medium text-[var(--cpc-navy)]">
                    {internship.slots} {internship.slots === 1 ? "slot" : "slots"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-xs font-medium text-[var(--cpc-slate)]">Status</dt>
                  <dd>
                    <Badge variant="outline" className="rounded-md border-[var(--border)] text-[var(--cpc-navy)]">
                      {internship.isOpen ? "Open" : "Closed"}
                    </Badge>
                  </dd>
                </div>
              </dl>

              <div className="border-t border-[var(--border)] px-6 py-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs font-semibold text-[var(--cpc-navy)]">Your application</h3>
                  {application ? (
                    <Badge variant="outline" className="rounded-md border-[var(--border)] text-[var(--cpc-navy)]">
                      {APPLICATION_STATUS_LABELS[application.status]}
                    </Badge>
                  ) : null}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
                  {application ? applicationStatusCopy(application.status) : "You haven't applied to this placement yet."}
                </p>
                {application?.status === "REJECTED" && application.rejectionReason ? (
                  <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">
                    Reason: {application.rejectionReason}
                  </p>
                ) : null}

                {!profile ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-crimson)]">
                    We couldn&apos;t find your student record. Contact the internship office before applying.
                  </p>
                ) : !isEligible ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
                    Your eligibility status is {humanizeStatus(profile.eligibilityStatus)}. You can apply once the internship office marks you eligible.
                  </p>
                ) : null}

                {!internship.isOpen ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
                    This placement is no longer accepting applications.
                  </p>
                ) : null}

                {applicationError ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
                    {applicationError}{" "}
                    <button
                      type="button"
                      onClick={() => setReloadKey((key) => key + 1)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--cpc-crimson)] hover:underline"
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      Try again
                    </button>
                  </p>
                ) : null}

                {hasExistingApplication && application ? (
                  <Link
                    href={`/student/applications/${application.id}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "mt-5 w-full border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                    )}
                  >
                    View application
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  onClick={openApply}
                  disabled={!canApply}
                  className={cn("w-full", hasExistingApplication ? "mt-2" : "mt-5 bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90")}
                >
                  {withdrawn ? "Resubmit application" : "Apply for this internship"}
                </Button>
              </div>
            </aside>
          </div>
        </>
      )}

      <Dialog open={applyOpen} onOpenChange={(open) => { if (!open) closeApply() }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {withdrawn ? "Resubmit application" : "Apply for this internship"}
            </DialogTitle>
            <DialogDescription>
              Your application will be sent to the internship office for review. A cover letter is optional.
            </DialogDescription>
          </DialogHeader>

          <form id="internship-apply-form" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="internship-cover-letter">Cover letter (optional)</FieldLabel>
                <Textarea
                  id="internship-cover-letter"
                  rows={6}
                  maxLength={2000}
                  placeholder="Tell the internship office why this placement interests you."
                  aria-invalid={!!errors.coverLetter}
                  {...form.register("coverLetter")}
                />
                <FieldError errors={[errors.coverLetter]} />
                <p className="text-xs text-[var(--cpc-slate)]">Up to 2000 characters. You can leave this blank.</p>
              </Field>
            </FieldGroup>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={closeApply}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="internship-apply-form"
              disabled={isSubmitting}
              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
            >
              {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {isSubmitting ? "Submitting…" : withdrawn ? "Resubmit" : "Submit application"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
