"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Inbox, LoaderCircle, RotateCw, Search, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { academicService, type Department } from "@/services/academic.service"
import {
  adminService,
  type AdminCompany,
  type AdminDeployment,
  type AdminDeploymentFilters,
  type AdminDeploymentSummary,
} from "@/services/admin.service"
import type { DeploymentStatus } from "@/services/deployment.service"

const ALL = "all"
const TABLE_COLUMNS = 9
const LOADING_ROWS = [0, 1, 2, 3, 4]

type StatusFilter = typeof ALL | DeploymentStatus

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: ALL, label: "All statuses" },
  { value: "PENDING_ACCEPTANCE", label: "Pending acceptance" },
  { value: "DEPLOYED", label: "Deployed" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
]

const ZERO_SUMMARY: AdminDeploymentSummary = {
  total: 0,
  pendingAcceptance: 0,
  active: 0,
  completed: 0,
  cancelled: 0,
  reports: { total: 0, pending: 0, reviewed: 0, revisionRequested: 0, approved: 0 },
  evaluations: { total: 0, pending: 0, submitted: 0, reviewed: 0 },
}

function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function count(value: number): string {
  return value.toLocaleString("en-PH")
}

function fullName(person: { firstName: string; lastName: string }): string {
  return [person.firstName, person.lastName].filter(Boolean).join(" ") || "Unnamed account"
}

function initials(person: { firstName: string; lastName: string }): string {
  const first = person.firstName?.trim().charAt(0) ?? ""
  const last = person.lastName?.trim().charAt(0) ?? ""
  return `${first}${last}`.toUpperCase() || "S"
}

function formatDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(date)
}

function statusLabel(status: DeploymentStatus): string {
  if (status === "PENDING_ACCEPTANCE") return "Pending acceptance"
  if (status === "DEPLOYED") return "Deployed"
  if (status === "IN_PROGRESS") return "In progress"
  if (status === "COMPLETED") return "Completed"
  if (status === "CANCELLED") return "Cancelled"
  return status
}

function statusDotClass(status: DeploymentStatus): string {
  if (status === "PENDING_ACCEPTANCE") return "bg-[var(--cpc-gold)]"
  if (status === "DEPLOYED") return "bg-[var(--cpc-navy)]"
  if (status === "IN_PROGRESS") return "bg-[var(--cpc-crimson)]"
  if (status === "COMPLETED") return "bg-[var(--cpc-navy)]"
  if (status === "CANCELLED") return "bg-[var(--cpc-crimson)]"
  return "bg-[var(--cpc-slate)]"
}

function StatusChip({ status }: { status: DeploymentStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusDotClass(status))} aria-hidden="true" />
      {statusLabel(status)}
    </span>
  )
}

function reportLine(deployment: AdminDeployment): string {
  const { total, pending, reviewed, revisionRequested, approved } = deployment.reportCounts
  if (total === 0) return "No weekly reports submitted"

  const parts: string[] = []
  if (approved > 0) parts.push(`${count(approved)} approved`)
  if (reviewed > 0) parts.push(`${count(reviewed)} reviewed`)
  if (pending > 0) parts.push(`${count(pending)} pending`)
  if (revisionRequested > 0) parts.push(`${count(revisionRequested)} revision`)
  return parts.length > 0 ? parts.join(", ") : "No status recorded"
}

function evaluationLine(deployment: AdminDeployment): string {
  const { total, pending, submitted, reviewed } = deployment.evaluationCounts
  if (total === 0) return "Not started"
  if (reviewed > 0) return "Reviewed"
  if (submitted > 0) return "Submitted"
  if (pending > 0) return "Pending"
  return "Not started"
}

function hoursPercent(completed: number, required: number): number {
  if (!Number.isFinite(required) || required <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((completed / required) * 100)))
}

/**
 * Read-only cross-college deployment ledger. Placements, monitoring totals, and
 * filter options all come from live administrator endpoints.
 */
export function AdminDeploymentOverview() {
  const [departmentId, setDepartmentId] = useState<string>(ALL)
  const [companyId, setCompanyId] = useState<string>(ALL)
  const [status, setStatus] = useState<StatusFilter>(ALL)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [deployments, setDeployments] = useState<AdminDeployment[]>([])
  const [summary, setSummary] = useState<AdminDeploymentSummary | null>(null)
  const [departments, setDepartments] = useState<Department[]>([])
  const [companies, setCompanies] = useState<AdminCompany[]>([])
  const [catalogError, setCatalogError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [catalogKey, setCatalogKey] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const [departmentsResult, companiesResult] = await Promise.allSettled([
        academicService.getDepartments(),
        adminService.listCompanies(),
      ])
      if (cancelled) return

      const departmentsOk =
        departmentsResult.status === "fulfilled" && departmentsResult.value.status === "success"
      const companiesOk =
        companiesResult.status === "fulfilled" && companiesResult.value.status === "success"

      setCatalogError(!departmentsOk || !companiesOk)
      if (departmentsResult.status === "fulfilled" && departmentsResult.value.status === "success") {
        setDepartments(departmentsResult.value.data?.departments ?? [])
      }
      if (companiesResult.status === "fulfilled" && companiesResult.value.status === "success") {
        setCompanies(companiesResult.value.data?.companies ?? [])
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [catalogKey])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const filters: AdminDeploymentFilters = {}
        if (status !== ALL) filters.status = status
        if (departmentId !== ALL) filters.departmentId = departmentId
        if (companyId !== ALL) filters.companyId = companyId
        if (search) filters.search = search

        const response = await adminService.listDeployments(filters)
        if (cancelled) return
        if (response.status !== "success") {
          setDeployments([])
          setSummary(null)
          setError(response.message || "Could not load deployment oversight.")
          return
        }
        setDeployments(response.data?.deployments ?? [])
        setSummary(response.data?.summary ?? ZERO_SUMMARY)
      } catch (caught) {
        if (cancelled) return
        setDeployments([])
        setSummary(null)
        setError(errorMessage(caught, "Could not load deployment oversight."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [departmentId, companyId, status, search, reloadKey])

  const handleDepartmentChange = (value: string | null) => {
    const next = value ?? ALL
    setDepartmentId(next)
    if (companyId !== ALL) {
      const selected = companies.find((company) => company.id === companyId)
      if (next === ALL || !selected || selected.departmentId !== next) {
        setCompanyId(ALL)
      }
    }
  }

  const visibleCompanies =
    departmentId === ALL
      ? companies
      : companies.filter((company) => company.departmentId === departmentId)
  const departmentItems = [
    { value: ALL, label: "All departments" },
    ...departments.map((department) => ({ value: department.id, label: department.name })),
  ]
  const companyItems = [
    { value: ALL, label: "All companies" },
    ...visibleCompanies.map((company) => ({ value: company.id, label: company.name })),
  ]
  const statusItems = STATUS_FILTERS.map((item) => ({ value: item.value, label: item.label }))

  const departmentName = departments.find((item) => item.id === departmentId)?.name
  const companyName = companies.find((item) => item.id === companyId)?.name
  const statusPhrase = status === ALL ? null : statusLabel(status).toLowerCase()
  const phrases = [
    statusPhrase,
    departmentName,
    companyName,
    search ? `matching “${search}”` : null,
  ].filter((phrase): phrase is string => Boolean(phrase))
  const hasFilters = departmentId !== ALL || companyId !== ALL || status !== ALL || search.length > 0

  const currentSummary = summary ?? ZERO_SUMMARY
  const reportsNeedingAttention =
    currentSummary.reports.pending + currentSummary.reports.revisionRequested
  const summaryCards = [
    {
      label: "Total placements",
      value: currentSummary.total,
      detail: "Placements in the current view",
    },
    {
      label: "Pending acceptance",
      value: currentSummary.pendingAcceptance,
      detail: "Waiting for supervisor acceptance",
    },
    {
      label: "Active",
      value: currentSummary.active,
      detail: "Deployed or in progress",
    },
    {
      label: "Completed",
      value: currentSummary.completed,
      detail: "Finished placements",
    },
    {
      label: "Cancelled",
      value: currentSummary.cancelled,
      detail: "Placements that did not continue",
    },
  ]

  const clearFilters = () => {
    setDepartmentId(ALL)
    setCompanyId(ALL)
    setStatus(ALL)
    setSearchInput("")
    setSearch("")
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSearch(searchInput.trim())
  }

  const handleRefresh = () => {
    setReloadKey((key) => key + 1)
    setCatalogKey((key) => key + 1)
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Administrator</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Deployment oversight
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Monitor internship placements, weekly reports, and evaluations across every department of the college.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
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
        aria-label="Deployment summary"
        className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 xl:grid-cols-5"
      >
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-card px-5 py-5">
            <p className="text-xs font-medium text-[var(--cpc-slate)]">{card.label}</p>
            {isLoading && summary === null ? (
              <Skeleton className="mt-3 h-8 w-16" />
            ) : (
              <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[var(--cpc-navy)]">
                {count(card.value)}
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">{card.detail}</p>
          </div>
        ))}
      </section>

      <section
        aria-label="Monitoring summary"
        className="grid gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2"
      >
        <div className="bg-card px-5 py-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-medium text-[var(--cpc-navy)]">Reports needing attention</h2>
            {isLoading && summary === null ? (
              <Skeleton className="h-6 w-10" />
            ) : (
              <span className="font-serif text-2xl font-semibold tabular-nums text-[var(--cpc-crimson)]">
                {count(reportsNeedingAttention)}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">
            {count(currentSummary.reports.pending)} pending,{" "}
            {count(currentSummary.reports.revisionRequested)} revision requested
          </p>
        </div>
        <div className="bg-card px-5 py-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-medium text-[var(--cpc-navy)]">Evaluations awaiting review</h2>
            {isLoading && summary === null ? (
              <Skeleton className="h-6 w-10" />
            ) : (
              <span className="font-serif text-2xl font-semibold tabular-nums text-[var(--cpc-navy)]">
                {count(currentSummary.evaluations.submitted)}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--cpc-slate)]">
            {count(currentSummary.evaluations.pending)} pending,{" "}
            {count(currentSummary.evaluations.reviewed)} reviewed
          </p>
        </div>
      </section>

      <section aria-label="Deployment filters" className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="border-b dashboard-header px-4 py-3 sm:px-5">
          <h2 className="text-xs font-semibold text-[var(--cpc-on-navy)]">Placement filters</h2>
        </div>
        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4"
        >
          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-deployment-department" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Department
            </label>
            <Select items={departmentItems} value={departmentId} onValueChange={handleDepartmentChange}>
              <SelectTrigger
                id="admin-deployment-department"
                aria-label="Filter deployments by department"
                className="h-9 w-full data-[size=default]:h-9"
              >
                <SelectValue placeholder="All departments" />
              </SelectTrigger>
              <SelectContent>
                {departmentItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {catalogError ? (
              <p className="text-xs text-[var(--cpc-crimson)]">Some filter options are unavailable. Refresh to retry.</p>
            ) : null}
          </div>

          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-deployment-company" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Company
            </label>
            <Select
              items={companyItems}
              value={companyId}
              onValueChange={(value) => setCompanyId(value ?? ALL)}
            >
              <SelectTrigger
                id="admin-deployment-company"
                aria-label="Filter deployments by company"
                className="h-9 w-full data-[size=default]:h-9"
              >
                <SelectValue placeholder="All companies" />
              </SelectTrigger>
              <SelectContent>
                {companyItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-deployment-status" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Status
            </label>
            <Select
              items={statusItems}
              value={status}
              onValueChange={(value) => {
                const next = STATUS_FILTERS.find((item) => item.value === value)
                setStatus(next ? next.value : ALL)
              }}
            >
              <SelectTrigger
                id="admin-deployment-status"
                aria-label="Filter deployments by status"
                className="h-9 w-full data-[size=default]:h-9"
              >
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-deployment-search" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Search
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                id="admin-deployment-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Name, company, or ID"
                className="h-9 min-w-0 flex-1"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="shrink-0 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
              >
                <Search aria-hidden="true" />
                Search
              </Button>
            </div>
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("")
                  setSearch("")
                }}
                className="text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline"
              >
                Clear search
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {isLoading ? (
          <div className="h-4 w-64 animate-pulse rounded bg-[var(--muted)]" aria-hidden="true" />
        ) : !error ? (
          <p className="text-sm text-[var(--cpc-slate)]">
            {count(deployments.length)} {deployments.length === 1 ? "placement" : "placements"}
            {phrases.length ? `, ${phrases.join(", ")}` : ", across the college"}
          </p>
        ) : null}
        {hasFilters && !isLoading ? (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline"
          >
            Clear all filters
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load deployment oversight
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
      ) : !isLoading && deployments.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            {hasFilters ? "No placements match these filters" : "No placements on record"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {hasFilters
              ? "Try a different department, company, status, or search term. Placements appear here once deans deploy students."
              : "Placements will appear here once deans deploy students to company partners."}
          </p>
          {hasFilters ? (
            <Button
              type="button"
              variant="outline"
              onClick={clearFilters}
              className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[74rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[12.5rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="min-w-[11rem] text-xs text-[var(--cpc-on-navy-muted)]">Placement</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Department</TableHead>
                <TableHead className="min-w-[9.5rem] text-xs text-[var(--cpc-on-navy-muted)]">Supervisor</TableHead>
                <TableHead className="min-w-[6.5rem] text-xs text-[var(--cpc-on-navy-muted)]">Period</TableHead>
                <TableHead className="min-w-[6.5rem] text-xs text-[var(--cpc-on-navy-muted)]">Hours</TableHead>
                <TableHead className="min-w-[8rem] text-xs text-[var(--cpc-on-navy-muted)]">Reports</TableHead>
                <TableHead className="min-w-[6.5rem] text-xs text-[var(--cpc-on-navy-muted)]">Evaluation</TableHead>
                <TableHead className="min-w-[6.5rem] text-xs text-[var(--cpc-on-navy-muted)]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell colSpan={TABLE_COLUMNS} className="py-4">
                      <div className="h-7 w-full animate-pulse rounded bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                deployments.map((deployment) => {
                  const percent = hoursPercent(deployment.completedHours, deployment.requiredHours)
                  return (
                    <TableRow key={deployment.id}>
                      <TableCell className="min-w-0 whitespace-normal">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cpc-parchment)] font-serif text-sm font-semibold text-[var(--cpc-navy)]">
                            {initials(deployment.studentProfile.user)}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-medium text-[var(--cpc-navy)]">
                              {fullName(deployment.studentProfile.user)}
                            </span>
                            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                              {deployment.studentProfile.studentNumber}
                            </span>
                            <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                              {deployment.studentProfile.program.name}
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">{deployment.company.name}</span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                          {deployment.internship.title}
                        </span>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">{deployment.department.name}</span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">{deployment.department.code}</span>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">
                          {fullName(deployment.supervisor.user)}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                          {deployment.supervisor.position || "Position not provided"}
                        </span>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal text-sm text-[var(--cpc-slate)]">
                        <span className="block">{formatDate(deployment.startDate)}</span>
                        <span className="mt-0.5 block text-xs">
                          {deployment.endDate ? `to ${formatDate(deployment.endDate)}` : "No end date"}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <span className="block text-sm font-medium text-[var(--cpc-navy)]">
                          {count(deployment.completedHours)} / {count(deployment.requiredHours)} hrs
                        </span>
                        <span className="mt-2 block h-1.5 w-24 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden="true">
                          <span
                            className="block h-full rounded-full bg-[var(--cpc-navy)]"
                            style={{ width: `${percent}%` }}
                          />
                        </span>
                        <span className="mt-1 block text-xs text-[var(--cpc-slate)]">{percent}% complete</span>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block text-sm font-medium text-[var(--cpc-navy)]">
                          {deployment.reportCounts.total === 0
                            ? "No reports"
                            : `${count(deployment.reportCounts.total)} ${deployment.reportCounts.total === 1 ? "report" : "reports"}`}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--cpc-slate)]">
                          {reportLine(deployment)}
                        </span>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block text-sm font-medium text-[var(--cpc-navy)]">
                          {evaluationLine(deployment)}
                        </span>
                        {deployment.evaluationCounts.total > 0 ? (
                          <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                            {count(deployment.evaluationCounts.total)}{" "}
                            {deployment.evaluationCounts.total === 1 ? "evaluation" : "evaluations"}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <StatusChip status={deployment.status} />
                        {deployment.status === "CANCELLED" && deployment.cancelledReason ? (
                          <span className="mt-1 block max-w-[12rem] truncate text-xs text-[var(--cpc-slate)]" title={deployment.cancelledReason}>
                            {deployment.cancelledReason}
                          </span>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="text-xs text-[var(--cpc-slate)]">
        This oversight view is read only. Deans manage placements in their departments, and supervisors manage weekly reports and evaluations.
      </p>
    </div>
  )
}
