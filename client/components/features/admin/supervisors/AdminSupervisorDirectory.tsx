"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Inbox, LoaderCircle, RotateCw, Search, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { academicService, type Department } from "@/services/academic.service"
import { adminService, type AdminCompany, type AdminSupervisor } from "@/services/admin.service"

const ALL = "all"

const STATUS_FILTERS = [
  { value: ALL, label: "All statuses" },
  { value: "PENDING_VERIFICATION", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

const LOADING_ROWS = [0, 1, 2, 3]
const TABLE_COLUMNS = 6

function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function count(value: number): string {
  return value.toLocaleString("en-PH")
}

function fullName(supervisor: AdminSupervisor): string {
  const user = supervisor.user
  return [user.firstName, user.middleName, user.lastName].filter(Boolean).join(" ") || "Supervisor account"
}

function initials(supervisor: AdminSupervisor): string {
  const { firstName, lastName } = supervisor.user
  const first = firstName?.trim().charAt(0) ?? ""
  const last = lastName?.trim().charAt(0) ?? ""
  return `${first}${last}`.toUpperCase() || "S"
}

function formatDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-PH")
}

function statusLabel(status: string): string {
  if (status === "PENDING_VERIFICATION") return "Pending verification"
  if (status === "ACTIVE") return "Active"
  if (status === "SUSPENDED") return "Suspended"
  return status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (character) => character.toUpperCase())
}

function statusDotClass(status: string): string {
  if (status === "PENDING_VERIFICATION") return "bg-[var(--cpc-gold)]"
  if (status === "ACTIVE") return "bg-[var(--cpc-navy)]"
  if (status === "SUSPENDED") return "bg-[var(--cpc-crimson)]"
  return "bg-[var(--cpc-slate)]"
}

function StatusChip({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusDotClass(status))} aria-hidden="true" />
      {statusLabel(status)}
    </span>
  )
}

/**
 * Read-only, cross-college supervisor directory. Rows come from the live admin
 * endpoint; departments and companies are loaded once for filter options.
 */
export function AdminSupervisorDirectory() {
  const [departmentId, setDepartmentId] = useState<string>(ALL)
  const [companyId, setCompanyId] = useState<string>(ALL)
  const [status, setStatus] = useState<StatusFilter>(ALL)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [supervisors, setSupervisors] = useState<AdminSupervisor[]>([])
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
        const filters: {
          status?: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED"
          departmentId?: string
          companyId?: string
          search?: string
        } = {}
        if (status !== ALL) filters.status = status
        if (departmentId !== ALL) filters.departmentId = departmentId
        if (companyId !== ALL) filters.companyId = companyId
        if (search) filters.search = search

        const response = await adminService.listSupervisors(filters)
        if (cancelled) return
        if (response.status !== "success") {
          setSupervisors([])
          setError(response.message || "Could not load the supervisor directory.")
          return
        }
        setSupervisors(response.data?.supervisors ?? [])
      } catch (caught) {
        if (cancelled) return
        setSupervisors([])
        setError(errorMessage(caught, "Could not load the supervisor directory."))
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
  const statusPhrase =
    status === ALL
      ? null
      : status === "PENDING_VERIFICATION"
        ? "pending verification"
        : statusLabel(status).toLowerCase()
  const phrases = [
    statusPhrase,
    departmentName,
    companyName,
    search ? `matching “${search}”` : null,
  ].filter((phrase): phrase is string => Boolean(phrase))
  const hasFilters =
    departmentId !== ALL || companyId !== ALL || status !== ALL || search.length > 0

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
            Supervisor directory
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Company supervisors assigned to internships across every department of the college.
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

      <section aria-label="Supervisor directory filters" className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3 sm:px-5">
          <h2 className="text-xs font-semibold text-[var(--cpc-navy)]">Directory filters</h2>
        </div>
        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4"
        >
          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-supervisor-department" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Department
            </label>
            <Select items={departmentItems} value={departmentId} onValueChange={handleDepartmentChange}>
              <SelectTrigger
                id="admin-supervisor-department"
                aria-label="Filter supervisors by department"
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
            <label htmlFor="admin-supervisor-company" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Company
            </label>
            <Select
              items={companyItems}
              value={companyId}
              onValueChange={(value) => setCompanyId(value ?? ALL)}
            >
              <SelectTrigger
                id="admin-supervisor-company"
                aria-label="Filter supervisors by company"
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
            <label htmlFor="admin-supervisor-status" className="block text-xs font-medium text-[var(--cpc-slate)]">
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
                id="admin-supervisor-status"
                aria-label="Filter supervisors by status"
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
            <label htmlFor="admin-supervisor-search" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Search
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                id="admin-supervisor-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Name, email, or number"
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
          <div className="h-4 w-56 animate-pulse rounded bg-[var(--muted)]" aria-hidden="true" />
        ) : !error ? (
          <p className="text-sm text-[var(--cpc-slate)]">
            {count(supervisors.length)} {supervisors.length === 1 ? "supervisor" : "supervisors"}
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
            Couldn&apos;t load the supervisor directory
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
      ) : !isLoading && supervisors.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            {hasFilters ? "No supervisors match these filters" : "No supervisors in the directory"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {hasFilters
              ? "Try a different department, company, status, or search term. Verified supervisors will appear here."
              : "Supervisor accounts created by companies will appear here once they are on record."}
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
          <Table className="min-w-[70rem]">
            <TableHeader>
              <TableRow className="bg-[var(--cpc-parchment)] hover:bg-[var(--cpc-parchment)]">
                <TableHead className="min-w-[16rem] text-xs text-[var(--cpc-slate)]">Supervisor</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Company</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Department</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Contact</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Added</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell colSpan={TABLE_COLUMNS} className="py-4">
                      <div className="h-6 w-full animate-pulse rounded bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                supervisors.map((supervisor) => (
                  <TableRow key={supervisor.id}>
                    <TableCell className="min-w-0 whitespace-normal">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cpc-parchment)] font-serif text-sm font-semibold text-[var(--cpc-navy)]">
                          {initials(supervisor)}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium text-[var(--cpc-navy)]">{fullName(supervisor)}</span>
                          <span className="mt-0.5 block break-all text-xs text-[var(--cpc-slate)]">
                            {supervisor.user.email}
                          </span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="min-w-0 whitespace-normal">
                      <span className="block font-medium text-[var(--cpc-navy)]">
                        {supervisor.company?.name ?? "Not assigned"}
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                        {supervisor.position || "Position not provided"}
                      </span>
                    </TableCell>
                    <TableCell className="min-w-0 whitespace-normal">
                      <span className="block font-medium text-[var(--cpc-navy)]">
                        {supervisor.company?.department?.name ?? "Not assigned"}
                      </span>
                      {supervisor.company?.department?.code ? (
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                          {supervisor.company.department.code}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="min-w-0 whitespace-normal text-sm text-[var(--cpc-slate)]">
                      {supervisor.user.contactNumber || "Not provided"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                      {formatDate(supervisor.createdAt)}
                    </TableCell>
                    <TableCell>
                      <StatusChip status={supervisor.user.accountStatus} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="text-xs text-[var(--cpc-slate)]">
        Supervisor accounts are reviewed by deans. This directory is read only.
      </p>
    </div>
  )
}
