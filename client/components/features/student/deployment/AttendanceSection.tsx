"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Inbox, LoaderCircle, Pencil, Plus, TriangleAlert } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { ATTENDANCE_STATUS_LABELS, count, errorMessage, errorStatus, formatShortDate, timeRange, toDateInputValue, toIsoDate, toIsoDateTime, toTimeInputValue } from "@/components/features/student/deployment/deploymentHelpers"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { attendanceService, attendanceStatusSchema, type Attendance, type AttendanceStatus } from "@/services/attendance.service"

const STATUS_ITEMS = [
  { value: "PRESENT", label: "Present" },
  { value: "LATE", label: "Late" },
  { value: "HALF_DAY", label: "Half day" },
  { value: "ABSENT", label: "Absent" },
] as const

const STATUS_DOTS: Record<AttendanceStatus, string> = {
  PRESENT: "bg-[var(--cpc-navy)]",
  LATE: "bg-[var(--cpc-gold)]",
  HALF_DAY: "bg-[var(--cpc-gold)]",
  ABSENT: "bg-[var(--cpc-crimson)]",
}

const attendanceFormSchema = z.object({
  date: z.string().min(1, "Date is required."),
  timeIn: z.string(),
  timeOut: z.string(),
  status: attendanceStatusSchema,
  remarks: z.string().max(500, "Remarks cannot exceed 500 characters."),
}).refine((values) => !values.timeIn || !values.timeOut || values.timeOut > values.timeIn, {
  message: "Time out must be after time in.",
  path: ["timeOut"],
})

type AttendanceFormValues = z.infer<typeof attendanceFormSchema>

type Editor = { mode: "create" } | { mode: "edit"; record: Attendance }

function weekday(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-PH", { weekday: "long", timeZone: "Asia/Manila" }).format(date)
}

function AttendanceStatusChip({ status }: { status: AttendanceStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {ATTENDANCE_STATUS_LABELS[status]}
    </span>
  )
}

interface AttendanceSectionProps {
  deploymentId: string
  isActive: boolean
  reloadKey: number
  onRecordsChanged: () => void
}

/** Daily hour log for the selected placement, with student-side create and edit. */
export function AttendanceSection({ deploymentId, isActive, reloadKey, onRecordsChanged }: AttendanceSectionProps) {
  const [records, setRecords] = useState<Attendance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [busy, setBusy] = useState(false)

  const form = useForm<AttendanceFormValues>({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: { date: "", timeIn: "", timeOut: "", status: "PRESENT", remarks: "" },
  })
  const { isSubmitting } = form.formState

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await attendanceService.list({ deploymentId })
        if (cancelled) return
        if (response.status !== "success") {
          setRecords([])
          setError(response.message || "Could not load your attendance.")
          return
        }
        setRecords(
          (response.data?.attendances ?? [])
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date) || (b.timeIn ?? "").localeCompare(a.timeIn ?? "")),
        )
      } catch (caught) {
        if (cancelled) return
        setRecords([])
        setError(errorMessage(caught, "Could not load your attendance."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [deploymentId, reloadKey])

  const openCreate = () => {
    form.reset({ date: toDateInputValue(new Date().toISOString()), timeIn: "", timeOut: "", status: "PRESENT", remarks: "" })
    setEditor({ mode: "create" })
  }

  const openEdit = (record: Attendance) => {
    form.reset({
      date: toDateInputValue(record.date),
      timeIn: toTimeInputValue(record.timeIn),
      timeOut: toTimeInputValue(record.timeOut),
      status: record.status,
      remarks: record.remarks ?? "",
    })
    setEditor({ mode: "edit", record })
  }

  const closeEditor = () => {
    if (busy) return
    setEditor(null)
    form.reset()
  }

  const onSubmit = async (values: AttendanceFormValues) => {
    const current = editor
    if (!current) return

    const timeIn = values.timeIn ? toIsoDateTime(values.date, values.timeIn) : null
    const timeOut = values.timeOut ? toIsoDateTime(values.date, values.timeOut) : null
    if ((values.timeIn && !timeIn) || (values.timeOut && !timeOut)) {
      toast.error("Check the date and time values and try again.")
      return
    }

    setBusy(true)
    try {
      let response
      if (current.mode === "create") {
        const date = toIsoDate(values.date)
        if (!date) {
          toast.error("Enter a valid date.")
          return
        }
        response = await attendanceService.create({
          deploymentId,
          date,
          ...(timeIn ? { timeIn } : {}),
          ...(timeOut ? { timeOut } : {}),
          status: values.status,
          ...(values.remarks.trim() ? { remarks: values.remarks.trim() } : {}),
        })
      } else {
        response = await attendanceService.update(current.record.id, {
          timeIn,
          timeOut,
          status: values.status,
          remarks: values.remarks.trim() || null,
        })
      }

      if (response.status === "success") {
        toast.success(response.message || (current.mode === "create" ? "Attendance logged" : "Attendance updated"))
        setEditor(null)
        onRecordsChanged()
        return
      }

      toast.error(response.message || "Could not save this attendance record.")
      if (response.code === 409 || response.code === 404) {
        setEditor(null)
        onRecordsChanged()
      }
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not save this attendance record."))
      const status = errorStatus(caught)
      if (status === 409 || status === 404) {
        setEditor(null)
        onRecordsChanged()
      }
    } finally {
      setBusy(false)
    }
  }

  const formBusy = busy || isSubmitting
  const totalHours = records.reduce((sum, record) => sum + (Number.isFinite(record.hoursRendered) ? record.hoursRendered : 0), 0)

  return (
    <section aria-labelledby="attendance-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="attendance-heading" className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">Attendance</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--cpc-slate)]">Your daily hour log. Verified entries cannot be changed.</p>
        </div>
        {isActive ? (
          <Button type="button" onClick={openCreate} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
            <Plus aria-hidden="true" />
            Log attendance
          </Button>
        ) : null}
      </div>

      {!isLoading && !error ? (
        <p className="text-xs text-[var(--cpc-slate)]">
          {count(records.length)} {records.length === 1 ? "record" : "records"}, {count(Math.round(totalHours * 100) / 100)} hours logged
        </p>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-10 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-base font-semibold text-[var(--cpc-navy)]">Couldn&apos;t load attendance</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cpc-slate)]">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRecordsChanged} className="mt-5 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
            Try again
          </Button>
        </div>
      ) : isLoading ? (
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-card" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <div key={row} className="grid gap-4 px-5 py-4 lg:grid-cols-[10rem_1fr_auto] sm:items-center">
              <div className="h-5 w-24 rounded bg-[var(--muted)]" />
              <div>
                <div className="h-4 w-32 rounded bg-[var(--muted)]" />
                <div className="mt-2 h-3 w-56 max-w-full rounded bg-[var(--muted)]" />
              </div>
              <div className="h-7 w-24 rounded-md bg-[var(--muted)]" />
            </div>
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-10 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-base font-semibold text-[var(--cpc-navy)]">No attendance logged yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            {isActive ? "Log your first day of attendance to start building your hour record." : "There are no attendance records for this placement."}
          </p>
          {isActive ? (
            <Button type="button" variant="outline" size="sm" onClick={openCreate} className="mt-5 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
              Log attendance
            </Button>
          ) : null}
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-card">
          {records.map((record) => {
            const canEdit = isActive && record.verifiedAt === null
            return (
              <li key={record.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[10rem_1fr_auto] sm:items-center sm:gap-5">
                <div>
                  <p className="font-serif text-base font-semibold text-[var(--cpc-navy)]">{formatShortDate(record.date)}</p>
                  <p className="mt-0.5 text-xs text-[var(--cpc-slate)]">{weekday(record.date)}</p>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm text-[var(--cpc-navy)]">{timeRange(record.timeIn, record.timeOut)}</span>
                    <span className="text-xs text-[var(--cpc-slate)]">{count(record.hoursRendered)} hrs</span>
                  </div>
                  {record.remarks ? <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--cpc-slate)]">{record.remarks}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <AttendanceStatusChip status={record.status} />
                  {record.verifiedAt ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cpc-navy)]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--cpc-slate)]">Pending</span>
                  )}
                  {canEdit ? (
                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(record)} className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]">
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={editor !== null} onOpenChange={(open) => { if (!open) closeEditor() }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {editor?.mode === "edit" ? "Edit attendance" : "Log attendance"}
            </DialogTitle>
            <DialogDescription>
              {editor?.mode === "edit"
                ? "Update your time in, time out, status, and remarks. The logged date stays the same."
                : "Record the hours you rendered for a day of your deployment."}
            </DialogDescription>
          </DialogHeader>

          <form id="attendance-form" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Controller
                name="date"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="attendance-date">Date</FieldLabel>
                    <Input id="attendance-date" type="date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} readOnly={editor?.mode === "edit"} aria-invalid={fieldState.invalid} className="h-10 data-[size=default]:h-10" />
                    <FieldError errors={[fieldState.error]} />
                    {editor?.mode === "edit" ? <p className="text-xs text-[var(--cpc-slate)]">The logged date cannot be changed.</p> : null}
                  </Field>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="timeIn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor="attendance-time-in">Time in</FieldLabel>
                      <Input id="attendance-time-in" type="time" value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-invalid={fieldState.invalid} className="h-10 data-[size=default]:h-10" />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  name="timeOut"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor="attendance-time-out">Time out</FieldLabel>
                      <Input id="attendance-time-out" type="time" value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-invalid={fieldState.invalid} className="h-10 data-[size=default]:h-10" />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
              <Controller
                name="status"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="attendance-status">Status</FieldLabel>
                    <Select
                      items={STATUS_ITEMS}
                      value={field.value}
                      onValueChange={(value) => {
                        const next = STATUS_ITEMS.find((item) => item.value === value)
                        if (next) field.onChange(next.value)
                      }}
                    >
                      <SelectTrigger id="attendance-status" aria-invalid={fieldState.invalid} className="h-10 w-full data-[size=default]:h-10">
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                name="remarks"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="attendance-remarks">Remarks</FieldLabel>
                    <Textarea id="attendance-remarks" rows={3} maxLength={500} placeholder="Optional note about this day." value={field.value} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </FieldGroup>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={formBusy} onClick={closeEditor}>
              Cancel
            </Button>
            <Button type="submit" form="attendance-form" disabled={formBusy} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
              {formBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {editor?.mode === "edit" ? "Save changes" : "Log attendance"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
