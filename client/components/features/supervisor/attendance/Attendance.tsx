"use client"

import { useEffect, useState } from "react"
import { Check, Inbox, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { attendanceService, type Attendance, type AttendanceStatus } from "@/services/attendance.service"

const LOADING_ROWS = [0, 1, 2, 3] as const

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  { value: "PRESENT", label: "Present" },
  { value: "LATE", label: "Late" },
  { value: "HALF_DAY", label: "Half day" },
  { value: "ABSENT", label: "Absent" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  LATE: "Late",
  HALF_DAY: "Half day",
  ABSENT: "Absent",
}

const STATUS_DOTS: Record<AttendanceStatus, string> = {
  PRESENT: "bg-[var(--cpc-navy)]",
  LATE: "bg-[var(--cpc-gold)]",
  HALF_DAY: "bg-[var(--cpc-gold)]",
  ABSENT: "bg-[var(--cpc-crimson)]",
}

function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

function formatTime(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
}

function timeRange(timeIn: string | null, timeOut: string | null): string {
  const start = formatTime(timeIn)
  const end = formatTime(timeOut)
  if (start === "—" && end === "—") return "—"
  return `${start} – ${end}`
}

function shouldRefresh(error: unknown): boolean {
  const status = errorStatus(error)
  return status === 409 || status === 404
}

function AttendanceStatusChip({ status }: { status: AttendanceStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}

/** Supervisor hour-log review with a single verify action guarded by confirmation. */
export function Attendance() {
  const [status, setStatus] = useState<StatusFilter>("ALL")
  const [attendances, setAttendances] = useState<Attendance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<Attendance | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await attendanceService.list(status === "ALL" ? undefined : { status })
        if (cancelled) return
        if (response.status !== "success") {
          setAttendances([])
          setError(response.message || "Could not load attendance records.")
          return
        }
        const loaded = response.data?.attendances ?? []
        setAttendances(
          loaded.slice().sort((a, b) => b.date.localeCompare(a.date)),
        )
      } catch (caught) {
        if (cancelled) return
        setAttendances([])
        setError(errorMessage(caught, "Could not load attendance records."))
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

  const closeConfirm = () => setConfirmTarget(null)

  const runVerify = async () => {
    const target = confirmTarget
    if (!target) return

    setBusyId(target.id)
    try {
      const response = await attendanceService.verify(target.id)
      if (response.status === "success" && response.data?.attendance) {
        const updated = response.data.attendance
        setAttendances((current) => current.map((record) => record.id === updated.id ? updated : record))
        closeConfirm()
        toast.success(response.message || "Attendance verified")
        return
      }
      toast.error(response.message || "Could not verify this record.")
      if (response.code === 409 || response.code === 404) setReloadKey((key) => key + 1)
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not verify this record."))
      if (shouldRefresh(caught)) setReloadKey((key) => key + 1)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Company Supervisor</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Attendance
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Verify the hour logs submitted by interns placed at your company.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={isLoading || busyId !== null}
          className="self-start border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
        >
          {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
          {isLoading ? "Refreshing…" : "Refresh"}
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Select items={STATUS_FILTERS} value={status} onValueChange={handleStatusChange}>
          <SelectTrigger aria-label="Filter attendance by status" className="h-9 w-48 data-[size=default]:h-9">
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
            {attendances.length} {attendances.length === 1 ? "record" : "records"} shown
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load attendance records
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            Try again
          </Button>
        </div>
      ) : !isLoading && attendances.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No attendance records in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Choose a different status filter, or refresh the list to check for new hour logs.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            Refresh
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[84rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Internship</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Date</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Time in/out</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Hours</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Status</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Verification</TableHead>
                <TableHead className="text-right text-xs text-[var(--cpc-on-navy-muted)]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell className="py-4">
                      <div className="h-4 w-32 rounded bg-[var(--muted)]" />
                      <div className="mt-2 h-3 w-24 rounded bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4"><div className="h-4 w-40 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-28 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-32 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-16 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-6 w-24 rounded-md bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-28 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4">
                      <div className="ml-auto h-7 w-20 rounded-md bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                attendances.map((attendance) => {
                  const rowBusy = busyId === attendance.id
                  return (
                    <TableRow key={attendance.id} aria-busy={rowBusy} className={cn(rowBusy && "opacity-60")}>
                      <TableCell className="whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">
                          {fullName(attendance.deployment.studentProfile.user)}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                          {attendance.deployment.studentProfile.studentNumber}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-normal text-sm text-[var(--cpc-navy)]">
                        {attendance.deployment.internship.title}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {formatDate(attendance.date)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {timeRange(attendance.timeIn, attendance.timeOut)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {attendance.hoursRendered} hrs
                      </TableCell>
                      <TableCell><AttendanceStatusChip status={attendance.status} /></TableCell>
                      <TableCell className="whitespace-normal">
                        {attendance.verifiedAt ? (
                          <span className="flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cpc-navy)]">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Verified
                            </span>
                            <span className="text-xs text-[var(--cpc-slate)]">{formatDate(attendance.verifiedAt)}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--cpc-slate)]">Pending</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end whitespace-nowrap">
                          {attendance.verifiedAt ? (
                            <span className="text-sm text-[var(--cpc-slate)]">—</span>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={rowBusy || isLoading || busyId !== null}
                              onClick={() => setConfirmTarget(attendance)}
                              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                            >
                              Verify
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={confirmTarget !== null} onOpenChange={(open) => { if (!open && busyId === null) closeConfirm() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              Verify attendance
            </DialogTitle>
            <DialogDescription>
              {confirmTarget
                ? `Verify the hour log for ${fullName(confirmTarget.deployment.studentProfile.user)} on ${formatDate(confirmTarget.date)}. This cannot be undone.`
                : "Confirm this hour log."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busyId !== null} onClick={closeConfirm}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busyId !== null}
              onClick={() => void runVerify()}
              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
            >
              {busyId !== null ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              Verify attendance
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
