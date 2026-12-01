"use client"

import { useEffect, useState, type ReactNode } from "react"
import { ArrowUpRight, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { adminService, type AdminStats as Stats } from "@/services/admin.service"

const FALLBACK_ERROR = "Could not load the administrator overview."
const PRIMARY_SKELETON = [0, 1, 2, 3]
const LEDGER_SKELETON = [3, 4, 2]

function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function count(value: number): string {
  return value.toLocaleString("en-PH")
}

interface LedgerRowProps {
  label: string
  detail: string
  value: number
  accent?: boolean
  href?: string
}

function LedgerRow({ label, detail, value, accent = false, href }: LedgerRowProps) {
  const heading = (
    <>
      <span className="block">{label}</span>
      <span className="mt-0.5 block text-xs font-normal text-[var(--cpc-slate)]">{detail}</span>
    </>
  )

  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--cpc-gold-line)] py-3 last:border-b-0">
      <dt className="min-w-0 text-sm font-medium leading-relaxed text-[var(--cpc-navy)]">
        {href ? (
          <Link href={href} className="inline-block underline-offset-4 transition-colors hover:text-[var(--cpc-crimson)] hover:underline">
            {heading}
          </Link>
        ) : (
          heading
        )}
      </dt>
      <dd
        className={cn(
          "font-serif text-lg font-semibold tabular-nums",
          accent ? "text-[var(--cpc-crimson)]" : "text-[var(--cpc-navy)]",
        )}
      >
        {count(value)}
      </dd>
    </div>
  )
}

function LedgerGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
      <div className="border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-5 py-4">
        <h3 className="font-serif text-base font-semibold tracking-tight text-[var(--cpc-navy)]">
          {title}
        </h3>
      </div>
      <dl className="px-5">{children}</dl>
    </section>
  )
}

function AdminStatsSkeleton() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading administrator overview">
      <div>
        <div className="h-px w-16 bg-[var(--cpc-gold-line)]" />
        <div className="mt-4 h-7 w-64 max-w-full rounded bg-[var(--muted)]" />
        <div className="mt-3 h-3 w-full max-w-md rounded bg-[var(--muted)]" />
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
        {PRIMARY_SKELETON.map((row) => (
          <div key={row} className="bg-card px-5 py-5">
            <div className="h-3 w-32 max-w-full rounded bg-[var(--muted)]" />
            <div className="mt-3 h-9 w-16 rounded bg-[var(--muted)]" />
            <div className="mt-3 h-3 w-28 max-w-full rounded bg-[var(--muted)]" />
          </div>
        ))}
      </div>

      {LEDGER_SKELETON.map((rows, group) => (
        <div key={group} className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
          <div className="h-12 bg-[var(--cpc-parchment)] px-5 py-4">
            <div className="h-4 w-32 rounded bg-[var(--muted)]" />
          </div>
          <div className="px-5">
            {Array.from({ length: rows }).map((_, row) => (
              <div key={row} className="flex items-center justify-between gap-4 border-b border-[var(--cpc-gold-line)] py-4 last:border-b-0">
                <div className="min-w-0 space-y-2">
                  <div className="h-4 w-28 max-w-full rounded bg-[var(--muted)]" />
                  <div className="h-3 w-48 max-w-full rounded bg-[var(--muted)]" />
                </div>
                <div className="h-6 w-12 shrink-0 rounded bg-[var(--muted)]" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Live administrator overview. Reads only the admin stats endpoint, so every
 * figure on screen comes from the backend — the loading and error states never
 * show placeholder numbers.
 */
export function AdminStats() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await adminService.getStats()
        if (cancelled) return
        if (response.status !== "success" || !response.data?.stats) {
          setStats(null)
          setError(response.message || FALLBACK_ERROR)
          return
        }
        setStats(response.data.stats)
      } catch (caught) {
        if (cancelled) return
        setStats(null)
        setError(errorMessage(caught, FALLBACK_ERROR))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const response = await adminService.getStats()
      if (response.status !== "success" || !response.data?.stats) {
        setError(response.message || FALLBACK_ERROR)
        return
      }
      setStats(response.data.stats)
      setError(null)
    } catch (caught) {
      setError(errorMessage(caught, FALLBACK_ERROR))
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <section aria-label="Administrator overview" className="space-y-6">
      {isLoading ? (
        <AdminStatsSkeleton />
      ) : error || !stats ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load the overview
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
      ) : (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div>
              <div className="h-px w-16 bg-[var(--cpc-gold)]" />
              <h2 className="mt-4 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)]">
                Campus operations ledger
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--cpc-slate)]">
                A live count of accounts, placements, and reviews across the college.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex shrink-0 items-center gap-2 self-start text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline disabled:opacity-60 disabled:no-underline"
            >
              {isRefreshing ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isRefreshing ? "Refreshing…" : "Refresh figures"}
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
            <dl className="grid grid-cols-1 gap-px bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
              <div className="min-w-0 bg-[var(--cpc-parchment)] px-5 py-5">
                <dt className="text-xs font-medium text-[var(--cpc-slate)]">Awaiting dean verification</dt>
                <dd className="mt-3">
                  <Link
                    href="/admin/deans"
                    className="group/dean inline-flex flex-col items-start text-left"
                  >
                    <span className="font-serif text-display-md font-semibold tabular-nums text-[var(--cpc-navy)] group-hover/dean:text-[var(--cpc-crimson)]">
                      {count(stats.accounts.deans.pending)}
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--cpc-crimson)] underline-offset-4 group-hover/dean:underline">
                      Review queue
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/dean:translate-x-0.5 group-hover/dean:-translate-y-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                </dd>
              </div>

              <div className="min-w-0 bg-card px-5 py-5">
                <dt className="text-xs font-medium text-[var(--cpc-slate)]">Eligible students</dt>
                <dd className="mt-3 font-serif text-display-md font-semibold tabular-nums text-[var(--cpc-navy)]">
                  {count(stats.accounts.students.eligible)}
                </dd>
                <dd className="mt-2 text-xs text-[var(--cpc-slate)]">
                  {count(stats.accounts.students.pendingEligibility)} awaiting eligibility
                </dd>
              </div>

              <div className="min-w-0 bg-card px-5 py-5">
                <dt className="text-xs font-medium text-[var(--cpc-slate)]">Active placements</dt>
                <dd className="mt-3 font-serif text-display-md font-semibold tabular-nums text-[var(--cpc-navy)]">
                  {count(stats.operations.deployments.active)}
                </dd>
                <dd className="mt-2 text-xs text-[var(--cpc-slate)]">
                  {count(stats.operations.internships.open)} internships open
                </dd>
              </div>

              <div className="min-w-0 bg-card px-5 py-5">
                <dt className="text-xs font-medium text-[var(--cpc-slate)]">Reports awaiting review</dt>
                <dd className="mt-3 font-serif text-display-md font-semibold tabular-nums text-[var(--cpc-crimson)]">
                  {count(stats.monitoring.reports.pending)}
                </dd>
                <dd className="mt-2 text-xs text-[var(--cpc-slate)]">
                  {count(stats.monitoring.reports.revisionRequested)} returned for revision
                </dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <LedgerGroup title="Accounts">
              <LedgerRow
                label="Deans"
                detail={`${count(stats.accounts.deans.active)} active, ${count(stats.accounts.deans.suspended)} suspended, ${count(stats.accounts.deans.pending)} pending`}
                value={stats.accounts.deans.total}
              />
              <LedgerRow
                label="Supervisors"
                detail={`${count(stats.accounts.supervisors.active)} active, ${count(stats.accounts.supervisors.suspended)} suspended, ${count(stats.accounts.supervisors.pending)} pending`}
                value={stats.accounts.supervisors.total}
                href="/admin/supervisors"
              />
              <LedgerRow
                label="Students"
                detail={`${count(stats.accounts.students.eligible)} eligible, ${count(stats.accounts.students.pendingEligibility)} awaiting eligibility, ${count(stats.accounts.students.ineligible)} ineligible`}
                value={stats.accounts.students.total}
              />
            </LedgerGroup>

            <LedgerGroup title="Placement pipeline">
              <LedgerRow
                label="Companies"
                detail={`${count(stats.operations.companies.active)} active`}
                value={stats.operations.companies.total}
                href="/admin/companies"
              />
              <LedgerRow
                label="Internships"
                detail={`${count(stats.operations.internships.open)} open`}
                value={stats.operations.internships.total}
              />
              <LedgerRow
                label="Applications"
                detail={`${count(stats.operations.applications.pending)} pending, ${count(stats.operations.applications.approved)} approved`}
                value={stats.operations.applications.total}
              />
              <LedgerRow
                label="Deployments"
                detail={`${count(stats.operations.deployments.pendingAcceptance)} awaiting acceptance, ${count(stats.operations.deployments.active)} active, ${count(stats.operations.deployments.completed)} completed`}
                value={stats.operations.deployments.total}
              />
            </LedgerGroup>
          </div>

          <LedgerGroup title="Monitoring">
            <LedgerRow
              label="Reports awaiting review"
              detail={`${count(stats.monitoring.reports.revisionRequested)} returned for revision, ${count(stats.monitoring.reports.approved)} approved`}
              value={stats.monitoring.reports.pending}
              accent
            />
            <LedgerRow
              label="Evaluations pending"
              detail={`${count(stats.monitoring.evaluations.submitted)} submitted, ${count(stats.monitoring.evaluations.reviewed)} reviewed`}
              value={stats.monitoring.evaluations.pending}
            />
          </LedgerGroup>
        </>
      )}
    </section>
  )
}
