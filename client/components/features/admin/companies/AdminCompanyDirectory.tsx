"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Inbox, LoaderCircle, RotateCw, Search, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { academicService, type Department } from "@/services/academic.service"
import { adminService, type AdminCompany } from "@/services/admin.service"

const ALL = "all"

const STATUS_FILTERS = [
  { value: ALL, label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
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

function websiteLabel(value: string): string {
  return value.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

function CompanyStatusChip({ isActive }: { isActive: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          isActive ? "bg-[var(--cpc-navy)]" : "bg-[var(--cpc-slate)]",
        )}
        aria-hidden="true"
      />
      {isActive ? "Active" : "Inactive"}
    </span>
  )
}

/**
 * Read-only, cross-college company directory. Every row comes from the live
 * admin endpoint; the department list is loaded separately for filter options.
 */
export function AdminCompanyDirectory() {
  const [departmentId, setDepartmentId] = useState<string>(ALL)
  const [status, setStatus] = useState<StatusFilter>(ALL)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [companies, setCompanies] = useState<AdminCompany[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [catalogError, setCatalogError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [catalogKey, setCatalogKey] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const response = await academicService.getDepartments()
        if (cancelled) return
        if (response.status !== "success") {
          setCatalogError(true)
          return
        }
        setDepartments(response.data?.departments ?? [])
        setCatalogError(false)
      } catch {
        if (!cancelled) setCatalogError(true)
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
        const filters: { departmentId?: string; isActive?: boolean; search?: string } = {}
        if (departmentId !== ALL) filters.departmentId = departmentId
        if (status === "ACTIVE") filters.isActive = true
        if (status === "INACTIVE") filters.isActive = false
        if (search) filters.search = search

        const response = await adminService.listCompanies(filters)
        if (cancelled) return
        if (response.status !== "success") {
          setCompanies([])
          setError(response.message || "Could not load the company directory.")
          return
        }
        setCompanies(response.data?.companies ?? [])
      } catch (caught) {
        if (cancelled) return
        setCompanies([])
        setError(errorMessage(caught, "Could not load the company directory."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [departmentId, status, search, reloadKey])

  const departmentItems = [
    { value: ALL, label: "All departments" },
    ...departments.map((department) => ({ value: department.id, label: department.name })),
  ]
  const statusItems = STATUS_FILTERS.map((item) => ({ value: item.value, label: item.label }))

  const departmentName = departments.find((item) => item.id === departmentId)?.name
  const phrases = [
    status === "ACTIVE" ? "active" : status === "INACTIVE" ? "inactive" : null,
    departmentName,
    search ? `matching “${search}”` : null,
  ].filter((phrase): phrase is string => Boolean(phrase))
  const hasFilters = departmentId !== ALL || status !== ALL || search.length > 0

  const clearFilters = () => {
    setDepartmentId(ALL)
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
            Company directory
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Partner companies hosting interns across every department of the college.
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

      <section aria-label="Company directory filters" className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3 sm:px-5">
          <h2 className="text-xs font-semibold text-[var(--cpc-navy)]">Directory filters</h2>
        </div>
        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3"
        >
          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-company-department" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Department
            </label>
            <Select
              items={departmentItems}
              value={departmentId}
              onValueChange={(value) => setDepartmentId(value ?? ALL)}
            >
              <SelectTrigger
                id="admin-company-department"
                aria-label="Filter companies by department"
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
              <p className="text-xs text-[var(--cpc-crimson)]">Departments unavailable. Refresh to retry.</p>
            ) : null}
          </div>

          <div className="min-w-0 space-y-2">
            <label htmlFor="admin-company-status" className="block text-xs font-medium text-[var(--cpc-slate)]">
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
                id="admin-company-status"
                aria-label="Filter companies by status"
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
            <label htmlFor="admin-company-search" className="block text-xs font-medium text-[var(--cpc-slate)]">
              Search
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                id="admin-company-search"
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
          <div className="h-4 w-52 animate-pulse rounded bg-[var(--muted)]" aria-hidden="true" />
        ) : !error ? (
          <p className="text-sm text-[var(--cpc-slate)]">
            {count(companies.length)} {companies.length === 1 ? "company" : "companies"}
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
            Couldn&apos;t load the company directory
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
      ) : !isLoading && companies.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            {hasFilters ? "No companies match these filters" : "No companies in the directory"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {hasFilters
              ? "Try a different department, status, or search term. Partner companies added by deans will appear here."
              : "Partner companies added by deans will appear here once they are on record."}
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
          <Table className="min-w-[66rem]">
            <TableHeader>
              <TableRow className="bg-[var(--cpc-parchment)] hover:bg-[var(--cpc-parchment)]">
                <TableHead className="min-w-[16rem] text-xs text-[var(--cpc-slate)]">Company</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Department</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Contact</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Supervisors</TableHead>
                <TableHead className="text-xs text-[var(--cpc-slate)]">Internships</TableHead>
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
                companies.map((company) => {
                  const supervisorCount = company._count?.supervisors ?? 0
                  const internshipCount = company._count?.internships ?? 0
                  return (
                    <TableRow key={company.id}>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">{company.name}</span>
                        <span className="mt-0.5 block break-words text-xs text-[var(--cpc-slate)]">
                          {company.address || "Address not provided"}
                        </span>
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">
                          {company.department?.name ?? "Not assigned"}
                        </span>
                        {company.department?.code ? (
                          <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                            {company.department.code}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="min-w-0 whitespace-normal">
                        {company.contactEmail || company.contactNumber || company.website ? (
                          <span className="min-w-0">
                            {company.contactEmail ? (
                              <span className="block break-all text-sm text-[var(--cpc-navy)]">
                                {company.contactEmail}
                              </span>
                            ) : null}
                            {company.contactNumber ? (
                              <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                                {company.contactNumber}
                              </span>
                            ) : null}
                            {company.website ? (
                              <a
                                href={company.website}
                                target="_blank"
                                rel="noreferrer"
                                title={company.website}
                                className="mt-0.5 block max-w-[15rem] truncate text-xs text-[var(--cpc-crimson)] transition-colors hover:underline"
                              >
                                {websiteLabel(company.website)}
                              </a>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-sm text-[var(--cpc-slate)]">Not provided</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm font-medium text-[var(--cpc-navy)]">
                        {count(supervisorCount)} {supervisorCount === 1 ? "supervisor" : "supervisors"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm font-medium text-[var(--cpc-navy)]">
                        {count(internshipCount)} {internshipCount === 1 ? "internship" : "internships"}
                      </TableCell>
                      <TableCell>
                        <CompanyStatusChip isActive={company.isActive} />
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
        Company records are maintained by deans. This directory is read only.
      </p>
    </div>
  )
}
