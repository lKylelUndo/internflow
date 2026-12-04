"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Inbox, LoaderCircle, Pencil, Plus, RotateCw, TriangleAlert } from "lucide-react"
import { useForm, type Resolver } from "react-hook-form"
import { toast } from "sonner"
import { errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { createInternshipInputSchema, internshipService, updateInternshipInputSchema, type CreateInternshipInput, type Internship, type UpdateInternshipInput } from "@/services/internship.service"

const LOADING_ROWS = [0, 1, 2, 3] as const

interface InternshipFormValues {
  title: string
  description: string
  slots: string
  deadline: string
}

const EMPTY_FORM: InternshipFormValues = { title: "", description: "", slots: "1", deadline: "" }

function shouldRefresh(error: unknown): boolean {
  const status = errorStatus(error)
  return status === 409 || status === 404
}

function toFormValues(internship: Internship): InternshipFormValues {
  return {
    title: internship.title,
    description: internship.description,
    slots: String(internship.slots),
    deadline: internship.deadline ?? "",
  }
}

function InternshipStatusChip({ isOpen }: { isOpen: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", isOpen ? "bg-[var(--cpc-navy)]" : "bg-[var(--cpc-slate)]")} aria-hidden="true" />
      {isOpen ? "Open" : "Closed"}
    </span>
  )
}

/** Supervisor placement list, with create, edit, and open/close controls. */
export function Internships() {
  const [internships, setInternships] = useState<Internship[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Internship | null>(null)

  const schema = editing ? updateInternshipInputSchema : createInternshipInputSchema
  const resolver = zodResolver(schema) as unknown as Resolver<InternshipFormValues>
  const form = useForm<InternshipFormValues>({ resolver, defaultValues: EMPTY_FORM })
  const { errors, isSubmitting } = form.formState

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await internshipService.listSupervisorInternships()
        if (cancelled) return
        if (response.status !== "success") {
          setInternships([])
          setError(response.message || "Could not load internships.")
          return
        }
        const loaded = response.data?.internships ?? []
        setInternships(
          loaded.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        )
      } catch (caught) {
        if (cancelled) return
        setInternships([])
        setError(errorMessage(caught, "Could not load internships."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const openCreate = () => {
    form.reset(EMPTY_FORM)
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (internship: Internship) => {
    form.reset(toFormValues(internship))
    setEditing(internship)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const handleToggle = async (internship: Internship) => {
    setBusyId(internship.id)
    try {
      const response = await internshipService.update(internship.id, { isOpen: !internship.isOpen })
      if (response.status !== "success") {
        toast.error(response.message || "Could not update the internship.")
        if (response.code === 409 || response.code === 404) setReloadKey((key) => key + 1)
        return
      }
      toast.success(response.message || (internship.isOpen ? "Internship closed" : "Internship reopened"))
      setReloadKey((key) => key + 1)
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not update the internship."))
      if (shouldRefresh(caught)) setReloadKey((key) => key + 1)
    } finally {
      setBusyId(null)
    }
  }

  const onSubmit = async (values: InternshipFormValues) => {
    const deadline = values.deadline?.trim() ?? ""
    const fallback = editing ? "Could not save the internship." : "Could not create the internship."
    try {
      if (editing) {
        const payload: UpdateInternshipInput = {
          title: values.title,
          description: values.description,
          slots: Number(values.slots),
          deadline: deadline || null,
        }
        const response = await internshipService.update(editing.id, payload)
        if (response.status !== "success") {
          toast.error(response.message || fallback)
          return
        }
        toast.success(response.message || "Internship updated")
      } else {
        const payload: CreateInternshipInput = {
          title: values.title,
          description: values.description,
          slots: Number(values.slots),
          ...(deadline ? { deadline } : {}),
        }
        const response = await internshipService.create(payload)
        if (response.status !== "success") {
          toast.error(response.message || fallback)
          return
        }
        toast.success(response.message || "Internship created")
      }
      closeForm()
      setReloadKey((key) => key + 1)
    } catch (caught) {
      toast.error(errorMessage(caught, fallback))
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Company Supervisor</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Internships
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Manage the placements your company hosts for Cordova Public College interns.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4 self-start">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={isLoading || busyId !== null}
            className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
          >
            {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
            {isLoading ? "Refreshing…" : "Refresh"}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            disabled={isLoading || busyId !== null}
            className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
          >
            <Plus aria-hidden="true" />
            New internship
          </Button>
        </div>
      </header>

      {!isLoading && !error ? (
        <p className="text-sm text-[var(--cpc-slate)]">
          {internships.length} {internships.length === 1 ? "internship" : "internships"} shown
        </p>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load internships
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
      ) : !isLoading && internships.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No internships yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Create a placement to start accepting applications from eligible students.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="mt-6 bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
          >
            <Plus aria-hidden="true" />
            Create internship
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
          <Table className="min-w-[56rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[18rem] text-xs text-[var(--cpc-on-navy-muted)]">Title</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Slots</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Deadline</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Status</TableHead>
                <TableHead className="text-right text-xs text-[var(--cpc-on-navy-muted)]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                LOADING_ROWS.map((row) => (
                  <TableRow key={row}>
                    <TableCell className="py-4">
                      <div className="h-4 w-40 rounded bg-[var(--muted)]" />
                      <div className="mt-2 h-3 w-56 rounded bg-[var(--muted)]" />
                    </TableCell>
                    <TableCell className="py-4"><div className="h-4 w-12 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-28 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-6 w-20 rounded-md bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4">
                      <div className="ml-auto flex justify-end gap-2">
                        <div className="h-7 w-16 rounded-md bg-[var(--muted)]" />
                        <div className="h-7 w-20 rounded-md bg-[var(--muted)]" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                internships.map((internship) => {
                  const rowBusy = busyId === internship.id
                  return (
                    <TableRow key={internship.id} aria-busy={rowBusy} className={cn(rowBusy && "opacity-60")}>
                      <TableCell className="min-w-0 whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">{internship.title}</span>
                        <span className="mt-0.5 block line-clamp-1 text-xs text-[var(--cpc-slate)]">{internship.description}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {internship.slots} {internship.slots === 1 ? "slot" : "slots"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {formatDate(internship.deadline)}
                      </TableCell>
                      <TableCell><InternshipStatusChip isOpen={internship.isOpen} /></TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={rowBusy || isLoading || busyId !== null}
                            onClick={() => openEdit(internship)}
                            className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                          >
                            <Pencil aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={rowBusy || isLoading || busyId !== null}
                            onClick={() => void handleToggle(internship)}
                            className={internship.isOpen
                              ? "border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
                              : "border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"}
                          >
                            {rowBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                            {internship.isOpen ? "Close" : "Reopen"}
                          </Button>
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

      <Dialog open={formOpen} onOpenChange={(open) => { if (!open && !isSubmitting) closeForm() }}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {editing ? "Edit internship" : "New internship"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the details of this placement. Changes are visible to applicants right away."
                : "Publish a placement for eligible students to apply to. The deadline is optional."}
            </DialogDescription>
          </DialogHeader>

          <form id="internship-form" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="internship-title">Title</FieldLabel>
                <Input id="internship-title" className="h-10 px-3" aria-invalid={!!errors.title} {...form.register("title")} />
                <FieldError errors={[errors.title]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="internship-description">Description</FieldLabel>
                <Textarea id="internship-description" rows={4} aria-invalid={!!errors.description} {...form.register("description")} />
                <FieldError errors={[errors.description]} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="internship-slots">Slots</FieldLabel>
                  <Input id="internship-slots" type="number" min={1} max={100} className="h-10 px-3" aria-invalid={!!errors.slots} {...form.register("slots")} />
                  <FieldError errors={[errors.slots]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="internship-deadline">Deadline (optional)</FieldLabel>
                  <Input id="internship-deadline" type="date" className="h-10 px-3" aria-invalid={!!errors.deadline} {...form.register("deadline")} />
                  <FieldError errors={[errors.deadline]} />
                </Field>
              </div>
            </FieldGroup>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={closeForm}>
              Cancel
            </Button>
            <Button type="submit" form="internship-form" disabled={isSubmitting} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
              {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {isSubmitting ? "Saving…" : editing ? "Save changes" : "Create internship"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
