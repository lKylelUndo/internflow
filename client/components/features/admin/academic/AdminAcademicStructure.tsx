"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Inbox, LoaderCircle, Pencil, Plus, RotateCw, Trash2, TriangleAlert } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { AdminAcademicSkeleton } from "@/components/features/admin/academic/AdminAcademicSkeleton"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { adminService, type AdminDepartment, type AdminProgram } from "@/services/admin.service"
import { z } from "zod"

const codeSchema = z.string()
  .trim()
  .min(2, "Enter at least 2 characters.")
  .max(20, "Use 20 characters or fewer.")
  .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers, and hyphens only.")

const departmentFormSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(2, "Enter at least 2 characters.").max(120, "Use 120 characters or fewer."),
})

const programFormSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(2, "Enter at least 2 characters.").max(150, "Use 150 characters or fewer."),
})

type DepartmentFormValues = z.infer<typeof departmentFormSchema>
type ProgramFormValues = z.infer<typeof programFormSchema>
type DepartmentEditor = AdminDepartment | "create" | null
type ProgramEditor = { department: AdminDepartment; program: AdminProgram | null } | null
type DeleteTarget =
  | { kind: "department"; department: AdminDepartment }
  | { kind: "program"; department: AdminDepartment; program: AdminProgram }
  | null

function errorMessage(error: unknown, fallback: string): string {
  const backendMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (typeof backendMessage === "string" && backendMessage.trim()) return backendMessage
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function count(value: number): string {
  return value.toLocaleString("en-PH")
}

function hasDependencies(department: AdminDepartment): boolean {
  const totals = department._count
  return totals.deanProfiles > 0
    || totals.studentProfiles > 0
    || totals.companies > 0
    || totals.deployments > 0
    || totals.ojtRequirements > 0
    || totals.programs > 0
}

function programHasRecords(program: AdminProgram): boolean {
  return (program._count?.studentProfiles ?? 0) > 0 || (program._count?.ojtRequirements ?? 0) > 0
}

/**
 * Administrator workspace for the college's departments and programs. Every
 * list row and count comes from the live admin endpoint; each mutation reports
 * the backend message and refetches the structure.
 */
export function AdminAcademicStructure() {
  const [departments, setDepartments] = useState<AdminDepartment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [departmentEditor, setDepartmentEditor] = useState<DepartmentEditor>(null)
  const [programEditor, setProgramEditor] = useState<ProgramEditor>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null)

  const departmentForm = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentFormSchema),
    defaultValues: { code: "", name: "" },
  })
  const programForm = useForm<ProgramFormValues>({
    resolver: zodResolver(programFormSchema),
    defaultValues: { code: "", name: "" },
  })
  const { errors: departmentErrors, isSubmitting: isDepartmentSubmitting } = departmentForm.formState
  const { errors: programErrors, isSubmitting: isProgramSubmitting } = programForm.formState

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await adminService.listAcademicStructure()
        if (cancelled) return
        if (response.status !== "success") {
          setDepartments([])
          setError(response.message || "Could not load the academic structure.")
          return
        }
        setDepartments(response.data?.departments ?? [])
        setHasLoaded(true)
      } catch (caught) {
        if (cancelled) return
        setDepartments([])
        setError(errorMessage(caught, "Could not load the academic structure."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const openDepartmentCreate = () => {
    departmentForm.reset({ code: "", name: "" })
    setDepartmentEditor("create")
  }

  const openDepartmentEdit = (department: AdminDepartment) => {
    departmentForm.reset({ code: department.code, name: department.name })
    setDepartmentEditor(department)
  }

  const closeDepartmentEditor = () => {
    if (busyKey === "department-form") return
    setDepartmentEditor(null)
    departmentForm.reset()
  }

  const openProgramCreate = (department: AdminDepartment) => {
    programForm.reset({ code: "", name: "" })
    setProgramEditor({ department, program: null })
  }

  const openProgramEdit = (department: AdminDepartment, program: AdminProgram) => {
    programForm.reset({ code: program.code, name: program.name })
    setProgramEditor({ department, program })
  }

  const closeProgramEditor = () => {
    if (busyKey === "program-form") return
    setProgramEditor(null)
    programForm.reset()
  }

  const closeDelete = () => {
    if (busyKey !== null && busyKey.startsWith("delete:")) return
    setDeleteTarget(null)
  }

  async function submitDepartment(values: DepartmentFormValues) {
    const target = departmentEditor
    if (!target) return

    setBusyKey("department-form")
    try {
      const response = target === "create"
        ? await adminService.createDepartment({ code: values.code, name: values.name })
        : await adminService.updateDepartment(target.id, { code: values.code, name: values.name })

      if (response.status === "success") {
        toast.success(response.message || (target === "create" ? "Department added." : "Department updated."))
        setDepartmentEditor(null)
        departmentForm.reset()
        setReloadKey((key) => key + 1)
      } else {
        toast.error(response.message || "Could not save the department.")
      }
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not save the department."))
    } finally {
      setBusyKey(null)
    }
  }

  async function submitProgram(values: ProgramFormValues) {
    const target = programEditor
    if (!target) return

    setBusyKey("program-form")
    try {
      const response = target.program
        ? await adminService.updateProgram(target.program.id, { code: values.code, name: values.name })
        : await adminService.createProgram({
          departmentId: target.department.id,
          code: values.code,
          name: values.name,
        })

      if (response.status === "success") {
        toast.success(response.message || (target.program ? "Program updated." : "Program added."))
        setProgramEditor(null)
        programForm.reset()
        setReloadKey((key) => key + 1)
      } else {
        toast.error(response.message || "Could not save the program.")
      }
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not save the program."))
    } finally {
      setBusyKey(null)
    }
  }

  async function confirmDelete() {
    const target = deleteTarget
    if (!target) return

    const key = target.kind === "department"
      ? `delete:department:${target.department.id}`
      : `delete:program:${target.program.id}`
    setBusyKey(key)
    try {
      const response = target.kind === "department"
        ? await adminService.deleteDepartment(target.department.id)
        : await adminService.deleteProgram(target.program.id)

      if (response.status === "success") {
        const label = target.kind === "department" ? target.department.name : target.program.name
        toast.success(response.message || `${label} removed.`)
        setDeleteTarget(null)
        setReloadKey((value) => value + 1)
      } else {
        toast.error(response.message || "Could not remove the record.")
      }
    } catch (caught) {
      toast.error(errorMessage(caught, "Could not remove the record."))
    } finally {
      setBusyKey(null)
    }
  }

  const totals = departments.reduce(
    (current, department) => {
      current.programs += department._count?.programs ?? department.programs?.length ?? 0
      current.students += department._count?.studentProfiles ?? 0
      current.companies += department._count?.companies ?? 0
      return current
    },
    { programs: 0, students: 0, companies: 0 },
  )
  const summary = [
    { label: "Departments", value: departments.length },
    { label: "Programs", value: totals.programs },
    { label: "Students", value: totals.students },
    { label: "Partner companies", value: totals.companies },
  ]
  const departmentBusy = departmentEditor !== null && (busyKey === "department-form" || isDepartmentSubmitting)
  const programBusy = programEditor !== null && (busyKey === "program-form" || isProgramSubmitting)
  const deleteBusy = deleteTarget !== null && busyKey !== null && busyKey.startsWith("delete:")

  return (
    <div className="space-y-8">
      <header className="animate-hero-in flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div className="min-w-0">
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Administrator</p>
          <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
            Academic structure
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Departments and programs that organize student placement at Cordova Public College.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-3 self-start">
          <Button
            type="button"
            onClick={openDepartmentCreate}
            disabled={isLoading || busyKey !== null}
            className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
          >
            <Plus aria-hidden="true" />
            Add department
          </Button>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={isLoading || busyKey !== null}
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline disabled:opacity-60 disabled:no-underline"
          >
            {isLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
            {isLoading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      {isLoading && !hasLoaded ? (
        <AdminAcademicSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center" role="alert">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load the academic structure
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
        <div className="space-y-8">
          <section aria-label="Academic structure totals" className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)]">
            <dl className="grid grid-cols-2 gap-px sm:grid-cols-4">
              {summary.map((item) => (
                <div key={item.label} className="min-w-0 bg-card px-4 py-4 sm:px-5">
                  <dt className="text-xs font-medium text-[var(--cpc-slate)]">{item.label}</dt>
                  <dd className="mt-1 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">{count(item.value)}</dd>
                </div>
              ))}
            </dl>
          </section>

          {departments.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
                <Inbox className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                No departments yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
                Add the college&apos;s departments to start organizing programs and placements.
              </p>
              <Button
                type="button"
                onClick={openDepartmentCreate}
                disabled={busyKey !== null}
                className="mt-6 bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
              >
                <Plus aria-hidden="true" />
                Add department
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              {departments.map((department) => {
                const programs = department.programs ?? []
                const blocked = hasDependencies(department)
                const counts = department._count
                return (
                  <section key={department.id} aria-label={`${department.name} department`} className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
                    <div className="flex flex-col gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex shrink-0 items-center rounded-md border border-[var(--cpc-gold-line)] bg-card px-2 py-1 text-xs font-semibold tracking-wide text-[var(--cpc-navy)]">
                            {department.code}
                          </span>
                          <h2 className="break-words font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                            {department.name}
                          </h2>
                        </div>
                        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--cpc-slate)]">
                          <div className="flex gap-1"><dt>Programs</dt><dd className="font-semibold text-[var(--cpc-navy)]">{count(programs.length)}</dd></div>
                          <div className="flex gap-1"><dt>Deans</dt><dd className="font-semibold text-[var(--cpc-navy)]">{count(counts.deanProfiles)}</dd></div>
                          <div className="flex gap-1"><dt>Students</dt><dd className="font-semibold text-[var(--cpc-navy)]">{count(counts.studentProfiles)}</dd></div>
                          <div className="flex gap-1"><dt>Companies</dt><dd className="font-semibold text-[var(--cpc-navy)]">{count(counts.companies)}</dd></div>
                          <div className="flex gap-1"><dt>Deployments</dt><dd className="font-semibold text-[var(--cpc-navy)]">{count(counts.deployments)}</dd></div>
                          <div className="flex gap-1"><dt>Requirements</dt><dd className="font-semibold text-[var(--cpc-navy)]">{count(counts.ojtRequirements)}</dd></div>
                        </dl>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyKey !== null}
                          onClick={() => openProgramCreate(department)}
                          className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                        >
                          <Plus aria-hidden="true" />
                          Add program
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyKey !== null}
                          onClick={() => openDepartmentEdit(department)}
                          className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                        >
                          <Pencil aria-hidden="true" />
                          Edit department
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={blocked || busyKey !== null}
                          title={blocked ? "Only empty departments can be removed." : undefined}
                          onClick={() => setDeleteTarget({ kind: "department", department })}
                          className="border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
                        >
                          <Trash2 aria-hidden="true" />
                          Delete department
                        </Button>
                      </div>
                    </div>

                    {programs.length === 0 ? (
                      <div className="flex flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
                        <p className="text-sm text-[var(--cpc-slate)]">No programs in this department yet.</p>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => openProgramCreate(department)}
                          className="self-start text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline disabled:opacity-60 disabled:no-underline"
                        >
                          Add a program
                        </button>
                      </div>
                    ) : (
                      <ul className="divide-y divide-[var(--border)]">
                        {programs.map((program) => {
                          const students = program._count?.studentProfiles ?? 0
                          const requirements = program._count?.ojtRequirements ?? 0
                          const cannotDelete = programHasRecords(program)
                          return (
                            <li key={program.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex shrink-0 items-center rounded-md border border-[var(--border)] bg-background px-2 py-0.5 text-xs font-semibold tracking-wide text-[var(--cpc-navy)]">
                                    {program.code}
                                  </span>
                                  <span className="break-words font-medium text-[var(--cpc-navy)]">{program.name}</span>
                                </div>
                                <p className="mt-1.5 text-xs text-[var(--cpc-slate)]">
                                  {count(students)} {students === 1 ? "student" : "students"}, {count(requirements)} {requirements === 1 ? "requirement" : "requirements"}
                                </p>
                                {cannotDelete ? (
                                  <p className="mt-1 text-xs text-[var(--cpc-slate)]">Programs with students or OJT requirements cannot be removed.</p>
                                ) : null}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={busyKey !== null}
                                  onClick={() => openProgramEdit(department, program)}
                                  className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                                >
                                  <Pencil aria-hidden="true" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={cannotDelete || busyKey !== null}
                                  title={cannotDelete ? "Programs with students or OJT requirements cannot be removed." : undefined}
                                  onClick={() => setDeleteTarget({ kind: "program", department, program })}
                                  className="border-[var(--cpc-crimson)]/40 text-[var(--cpc-crimson)] hover:bg-[var(--cpc-crimson)]/10 hover:text-[var(--cpc-crimson)]"
                                >
                                  <Trash2 aria-hidden="true" />
                                  Delete
                                </Button>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </section>
                )
              })}
            </div>
          )}

          {departments.length > 0 ? (
            <p className="text-xs text-[var(--cpc-slate)]">
              Only empty departments can be removed. Programs with students or OJT requirements are kept in place.
            </p>
          ) : null}
        </div>
      )}

      <Dialog open={departmentEditor !== null} onOpenChange={(open) => { if (!open) closeDepartmentEditor() }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {departmentEditor === "create" ? "Add department" : "Edit department"}
            </DialogTitle>
            <DialogDescription>
              Department codes are short identifiers used across placement records.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={departmentForm.handleSubmit(submitDepartment)} className="space-y-5">
            <fieldset disabled={departmentBusy} className="min-w-0 space-y-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="department-code">Code</FieldLabel>
                  <Input
                    id="department-code"
                    placeholder="e.g. CCS"
                    autoComplete="off"
                    aria-invalid={!!departmentErrors.code}
                    className="h-11 px-3.5"
                    {...departmentForm.register("code")}
                  />
                  <FieldError errors={[departmentErrors.code]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="department-name">Name</FieldLabel>
                  <Input
                    id="department-name"
                    placeholder="e.g. College of Computer Studies"
                    autoComplete="off"
                    aria-invalid={!!departmentErrors.name}
                    className="h-11 px-3.5"
                    {...departmentForm.register("name")}
                  />
                  <FieldError errors={[departmentErrors.name]} />
                </Field>
              </FieldGroup>
            </fieldset>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={departmentBusy} onClick={closeDepartmentEditor}>
                Cancel
              </Button>
              <Button type="submit" disabled={departmentBusy} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
                {departmentBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                {departmentEditor === "create" ? "Add department" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={programEditor !== null} onOpenChange={(open) => { if (!open) closeProgramEditor() }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {programEditor?.program ? "Edit program" : "Add program"}
            </DialogTitle>
            <DialogDescription>
              Programs belong to one department. The department cannot be changed here.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={programForm.handleSubmit(submitProgram)} className="space-y-5">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3">
              <p className="text-xs font-medium text-[var(--cpc-slate)]">Department</p>
              <p className="mt-1 text-sm font-medium text-[var(--cpc-navy)]">{programEditor?.department.name}</p>
              <span className="mt-2 inline-flex items-center rounded-md border border-[var(--cpc-gold-line)] bg-card px-2 py-0.5 text-xs font-semibold tracking-wide text-[var(--cpc-navy)]">
                {programEditor?.department.code}
              </span>
            </div>
            <fieldset disabled={programBusy} className="min-w-0 space-y-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="program-code">Code</FieldLabel>
                  <Input
                    id="program-code"
                    placeholder="e.g. BSIT"
                    autoComplete="off"
                    aria-invalid={!!programErrors.code}
                    className="h-11 px-3.5"
                    {...programForm.register("code")}
                  />
                  <FieldError errors={[programErrors.code]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="program-name">Name</FieldLabel>
                  <Input
                    id="program-name"
                    placeholder="e.g. Bachelor of Science in Information Technology"
                    autoComplete="off"
                    aria-invalid={!!programErrors.name}
                    className="h-11 px-3.5"
                    {...programForm.register("name")}
                  />
                  <FieldError errors={[programErrors.name]} />
                </Field>
              </FieldGroup>
            </fieldset>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={programBusy} onClick={closeProgramEditor}>
                Cancel
              </Button>
              <Button type="submit" disabled={programBusy} className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90">
                {programBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                {programEditor?.program ? "Save changes" : "Add program"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) closeDelete() }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
              {deleteTarget?.kind === "department" ? "Delete department" : "Delete program"}
            </DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `Remove ${deleteTarget.kind === "department" ? deleteTarget.department.name : deleteTarget.program.name} (${deleteTarget.kind === "department" ? deleteTarget.department.code : deleteTarget.program.code}). This cannot be undone.`
                : "Confirm this deletion."}
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-[var(--cpc-slate)]">
            {deleteTarget?.kind === "department"
              ? "Only empty departments can be removed."
              : "Programs with students or OJT requirements cannot be removed."}
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={deleteBusy} onClick={closeDelete}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteBusy}
              onClick={() => void confirmDelete()}
              className="bg-[var(--cpc-crimson)] text-[var(--cpc-crimson-foreground)] hover:bg-[var(--cpc-crimson)]/90"
            >
              {deleteBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {deleteTarget?.kind === "department" ? "Delete department" : "Delete program"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
