"use client"

import { useEffect, useState } from "react"
import { ArrowUpRight, Inbox, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { applicationService, type Application } from "@/services/application.service"
import { ApplicationStatusBadge, errorMessage, formatDate } from "@/components/features/student/applications/applicationPresentation"

const LOADING_ROWS = [0, 1, 2, 3] as const

const STATUS_FILTERS = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Not approved" },
  { value: "WITHDRAWN", label: "Withdrawn" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

/** Student-facing application list. Every row comes from the live application list endpoint. */
export function Applications() {
  const [status, setStatus] = useState<StatusFilter>("ALL")
  const [applications, setApplications] = useState<Application[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await applicationService.list(status === "ALL" ? undefined : { status })
        if (cancelled) return
        if (response.status !== "success") {
          setApplications([])
          setError(response.message || "Could not load applications.")
          return
        }
        const loaded = response.data?.applications ?? []
        setApplications(
          loaded.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        )
      } catch (caught) {
        if (cancelled) return
        setApplications([])
        setError(errorMessage(caught, "Could not load applications."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [status, reloadKey])

  const handleStatusChange = (value: string | null) => {
    const next = STATUS_FILTERS.find((filter) => filter.value === value)
    setStatus(next ? next.value : "ALL")
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Student</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Applications
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Follow every internship application you have submitted, from pending review through to a final decision.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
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

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Select items={STATUS_FILTERS} value={status} onValueChange={handleStatusChange}>
          <SelectTrigger aria-label="Filter applications by status" className="h-9 w-48 data-[size=default]:h-9">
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
            {applications.length} {applications.length === 1 ? "application" : "applications"} shown
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load applications
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]",
            )}
          >
            Try again
          </button>
        </div>
      ) : !isLoading && applications.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No applications in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Browse open placements in your department and apply, or choose a different status filter.
          </p>
          <Link
            href="/student/internships"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]",
            )}
          >
            Browse internships
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[48rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[16rem] text-xs text-[var(--cpc-on-navy-muted)]">Internship</TableHead>
                <TableHead className="min-w-[12rem] text-xs text-[var(--cpc-on-navy-muted)]">Company</TableHead>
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
                      <div className="h-4 w-40 rounded bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="h-4 w-32 rounded bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="h-6 w-24 rounded-md bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="h-4 w-28 rounded bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="ml-auto h-7 w-16 rounded-md bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                applications.map((application) => (
                  <TableRow key={application.id}>
                    <TableCell className="whitespace-normal">
                      <span className="block font-medium text-[var(--cpc-navy)]">{application.internship.title}</span>
                    </TableCell>
                    <TableCell className="whitespace-normal text-sm text-[var(--cpc-slate)]">
                      {application.internship.company.name}
                    </TableCell>
                    <TableCell>
                      <ApplicationStatusBadge status={application.status} />
                    </TableCell>
                    <TableCell className="text-sm text-[var(--cpc-slate)]">
                      {formatDate(application.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end whitespace-nowrap">
                        <Link
                          href={`/student/applications/${application.id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]",
                          )}
                        >
                          View
                          <ArrowUpRight aria-hidden="true" />
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
