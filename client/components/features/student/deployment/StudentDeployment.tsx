"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Inbox, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { AttendanceSection } from "@/components/features/student/deployment/AttendanceSection"
import { count, DEPLOYMENT_STATUS_LABELS, errorMessage, formatShortDate, fullName, hoursPercent, isActiveStatus } from "@/components/features/student/deployment/deploymentHelpers"
import { EvaluationSection } from "@/components/features/student/deployment/EvaluationSection"
import { ReportSection } from "@/components/features/student/deployment/ReportSection"
import { StudentDeploymentSkeleton } from "@/components/features/student/deployment/StudentDeploymentSkeleton"
import { Button, buttonVariants } from "@/components/ui/button"
import { useAuthContext } from "@/context/AuthContext"
import { cn } from "@/lib/utils"
import { deploymentService, type Deployment, type DeploymentStatus } from "@/services/deployment.service"

const STATUS_DOTS: Record<DeploymentStatus, string> = {
  PENDING_ACCEPTANCE: "bg-[var(--cpc-gold)]",
  DEPLOYED: "bg-[var(--cpc-navy)]",
  IN_PROGRESS: "bg-[var(--cpc-crimson)]",
  COMPLETED: "bg-[var(--cpc-slate)]",
  CANCELLED: "bg-[var(--cpc-crimson)]",
}

function StatusChip({ status }: { status: DeploymentStatus }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {DEPLOYMENT_STATUS_LABELS[status]}
    </span>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-[var(--cpc-slate)]">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-[var(--cpc-navy)]">{children}</dd>
    </div>
  )
}

function PlacementOverview({ deployment, departmentName, programName }: { deployment: Deployment; departmentName: string; programName: string }) {
  const percent = hoursPercent(deployment.completedHours, deployment.requiredHours)
  const remaining = Math.max(0, deployment.requiredHours - deployment.completedHours)

  return (
    <section aria-labelledby="placement-heading" className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
      <div className="flex flex-col gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--cpc-slate)]">Placement</p>
          <h2 id="placement-heading" className="mt-2 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">{deployment.company.name}</h2>
          <p className="mt-1 text-sm text-[var(--cpc-slate)]">{deployment.internship.title}</p>
        </div>
        <StatusChip status={deployment.status} />
      </div>
      <div className="grid gap-6 p-5 lg:grid-cols-[1fr_17rem]">
        <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <Detail label="Supervisor">
            {fullName(deployment.supervisor.user)}
            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{deployment.supervisor.position || "Position not provided"}</span>
          </Detail>
          <Detail label="Department">{departmentName}</Detail>
          <Detail label="Program">{programName}</Detail>
          <Detail label="Schedule">
            {formatShortDate(deployment.startDate)}
            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{deployment.endDate ? `to ${formatShortDate(deployment.endDate)}` : "No end date set"}</span>
          </Detail>
          <Detail label="Student number">{deployment.studentProfile.studentNumber}</Detail>
          <Detail label="Year level">{String(deployment.studentProfile.yearLevel)}</Detail>
          {deployment.status === "CANCELLED" && deployment.cancelledReason ? (
            <div className="sm:col-span-2">
              <Detail label="Cancellation reason">{deployment.cancelledReason}</Detail>
            </div>
          ) : null}
        </dl>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4">
          <p className="text-xs font-medium text-[var(--cpc-slate)]">Hours completed</p>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[var(--cpc-navy)]">
            {count(deployment.completedHours)} <span className="text-base font-normal text-[var(--cpc-slate)]">/ {count(deployment.requiredHours)}</span>
          </p>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--muted)]" role="progressbar" aria-label="Required hours completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="h-full rounded-full bg-[var(--cpc-navy)]" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">
            {deployment.requiredHours > 0
              ? `${percent}% complete, ${count(remaining)} ${remaining === 1 ? "hour" : "hours"} remaining`
              : "No hour requirement set for this placement."}
          </p>
        </div>
      </div>
    </section>
  )
}

/** Student-facing workspace for placement details, hour logs, reports, and evaluation. */
export function StudentDeployment() {
  const { user } = useAuthContext()
  const [deployments, setDeployments] = useState<Deployment[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await deploymentService.list()
        if (cancelled) return
        if (response.status !== "success") {
          setDeployments([])
          setError(response.message || "Could not load your placement.")
          return
        }
        setDeployments(response.data?.deployments ?? [])
        setHasLoaded(true)
      } catch (caught) {
        if (cancelled) return
        setDeployments([])
        setError(errorMessage(caught, "Could not load your placement."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const preferred = deployments.find((item) => isActiveStatus(item.status)) ?? deployments[0] ?? null
  const selected = deployments.find((item) => item.id === selectedId) ?? preferred
  const isActive = selected ? isActiveStatus(selected.status) : false
  const departmentName = user?.studentProfile?.department?.name ?? "—"
  const programName = user?.studentProfile?.program?.name ?? "—"

  const handleRecordsChanged = () => setReloadKey((key) => key + 1)

  useEffect(() => {
    if (!selected || window.location.hash !== "#evaluation") return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("evaluation")?.scrollIntoView({ behavior: "smooth", block: "start" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [selected])

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Student</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            My deployment
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Your placement, hour log, weekly reports, and supervisor evaluation in one workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center gap-2 self-start text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline disabled:opacity-60 disabled:no-underline"
        >
          {isLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {isLoading && !hasLoaded ? (
        <StudentDeploymentSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Couldn&apos;t load your placement</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)} className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
            Try again
          </Button>
        </div>
      ) : !selected ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-14 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">No placement yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Once a dean deploys you to a company, your placement, hour log, reports, and evaluation will appear here.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/student/internships" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]")}>
              Browse internships
            </Link>
            <Link href="/student/applications" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]")}>
              View applications
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {deployments.length > 1 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose a placement">
                <span className="mr-1 text-xs font-medium text-[var(--cpc-slate)]">Placements</span>
                {deployments.map((deployment) => {
                  const isSelected = deployment.id === selected.id
                  return (
                    <button
                      key={deployment.id}
                      type="button"
                      onClick={() => setSelectedId(deployment.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                        isSelected
                          ? "border-[var(--cpc-navy)] bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)]"
                          : "border-[var(--border)] bg-card text-[var(--cpc-slate)] hover:border-[var(--cpc-navy)]/40 hover:text-[var(--cpc-navy)]",
                      )}
                    >
                      <span>{deployment.company.name}</span>
                      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", isSelected ? "bg-[var(--cpc-gold)]" : STATUS_DOTS[deployment.status])} aria-hidden="true" />
                      <span className="opacity-75">{DEPLOYMENT_STATUS_LABELS[deployment.status]}</span>
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-[var(--cpc-slate)]">
                Showing {selected.company.name} ({DEPLOYMENT_STATUS_LABELS[selected.status]}). Select another placement to view its records.
              </p>
            </div>
          ) : null}

          <PlacementOverview deployment={selected} departmentName={departmentName} programName={programName} />

          {!isActive ? (
            <div className="rounded-lg border border-[var(--border)] border-l-2 border-l-[var(--cpc-gold)] bg-[var(--cpc-parchment)] px-4 py-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
              This placement is {DEPLOYMENT_STATUS_LABELS[selected.status].toLowerCase()} and kept as history. Its records are read only.
            </div>
          ) : null}

          <AttendanceSection key={`attendance-${selected.id}`} deploymentId={selected.id} isActive={isActive} reloadKey={reloadKey} onRecordsChanged={handleRecordsChanged} />
          <ReportSection key={`reports-${selected.id}`} deploymentId={selected.id} isActive={isActive} reloadKey={reloadKey} onRecordsChanged={handleRecordsChanged} />
          <EvaluationSection key={`evaluation-${selected.id}`} deploymentId={selected.id} reloadKey={reloadKey} />
        </div>
      )}
    </div>
  )
}
