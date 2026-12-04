"use client"

import { useEffect, useState } from "react"
import { Inbox, LoaderCircle, RotateCw, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { errorMessage, errorStatus, formatDate } from "@/components/features/student/applications/applicationPresentation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { deploymentService, type Deployment, type DeploymentStatus } from "@/services/deployment.service"

const LOADING_ROWS = [0, 1, 2, 3] as const

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  { value: "PENDING_ACCEPTANCE", label: "Pending acceptance" },
  { value: "DEPLOYED", label: "Deployed" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
] as const

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]
type DeploymentAction = "ACCEPT" | "COMPLETE"

const STATUS_LABELS: Record<DeploymentStatus, string> = {
  PENDING_ACCEPTANCE: "Pending acceptance",
  DEPLOYED: "Deployed",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
}

const STATUS_DOTS: Record<DeploymentStatus, string> = {
  PENDING_ACCEPTANCE: "bg-[var(--cpc-gold)]",
  DEPLOYED: "bg-[var(--cpc-navy)]",
  IN_PROGRESS: "bg-[var(--cpc-gold)]",
  COMPLETED: "bg-[var(--cpc-navy)]",
  CANCELLED: "bg-[var(--cpc-slate)]",
}

function fullName(user: { firstName: string; lastName: string }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not provided"
}

function hoursLabel(deployment: Deployment): string {
  const required = Number(deployment.requiredHours)
  const completed = Number(deployment.completedHours)
  if (!Number.isFinite(required) || required <= 0) return "Not set"
  return `${Number.isFinite(completed) ? completed : 0} / ${required} hrs`
}

function shouldRefresh(error: unknown): boolean {
  const status = errorStatus(error)
  return status === 409 || status === 404
}

function actionErrorMessage(error: unknown, action: DeploymentAction): string {
  const status = errorStatus(error)
  if (status === 409) {
    return action === "ACCEPT"
      ? "This deployment can no longer be accepted. The latest record has been loaded."
      : "This deployment can no longer be completed. The latest record has been loaded."
  }
  if (status === 404) return "This deployment could not be found."
  return errorMessage(error, action === "ACCEPT" ? "Could not accept the deployment." : "Could not complete the deployment.")
}

function DeploymentStatusChip({ status }: { status: DeploymentStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium whitespace-nowrap text-[var(--cpc-navy)]">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOTS[status])} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}

/** Supervisor deployment board. Accept and complete are the only actions offered here. */
export function Deployments() {
  const [status, setStatus] = useState<StatusFilter>("ALL")
  const [deployments, setDeployments] = useState<Deployment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<Deployment | null>(null)
  const [confirmAction, setConfirmAction] = useState<DeploymentAction | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await deploymentService.list(status === "ALL" ? undefined : status)
        if (cancelled) return
        if (response.status !== "success") {
          setDeployments([])
          setError(response.message || "Could not load deployments.")
          return
        }
        setDeployments(response.data?.deployments ?? [])
      } catch (caught) {
        if (cancelled) return
        setDeployments([])
        setError(errorMessage(caught, "Could not load deployments."))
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

  const openConfirm = (deployment: Deployment, action: DeploymentAction) => {
    setConfirmTarget(deployment)
    setConfirmAction(action)
  }

  const closeConfirm = () => {
    setConfirmTarget(null)
    setConfirmAction(null)
  }

  const runAction = async () => {
    const target = confirmTarget
    const action = confirmAction
    if (!target || !action) return

    setBusyId(target.id)
    try {
      const response = action === "ACCEPT"
        ? await deploymentService.accept(target.id)
        : await deploymentService.complete(target.id)
      if (response.status === "success" && response.data?.deployment) {
        const updated = response.data.deployment
        setDeployments((current) => current.map((deployment) => deployment.id === updated.id ? updated : deployment))
        closeConfirm()
        toast.success(response.message || (action === "ACCEPT" ? "Deployment accepted" : "Deployment completed"))
        if (status !== "ALL") setReloadKey((key) => key + 1)
        return
      }
      toast.error(response.message || "Could not update the deployment.")
      if (response.code === 409 || response.code === 404) setReloadKey((key) => key + 1)
    } catch (caught) {
      toast.error(actionErrorMessage(caught, action))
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
            Deployments
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
            Follow the interns assigned to your company, accept placements, and confirm when a deployment is complete.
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
          <SelectTrigger aria-label="Filter deployments by status" className="h-9 w-48 data-[size=default]:h-9">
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
            {deployments.length} {deployments.length === 1 ? "deployment" : "deployments"} shown
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load deployments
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
      ) : !isLoading && deployments.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No deployments in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            Choose a different status filter, or refresh the list to check for new placements.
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
          <Table className="min-w-[72rem]">
            <TableHeader>
              <TableRow className="dashboard-header dashboard-header-row">
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Student</TableHead>
                <TableHead className="min-w-[14rem] text-xs text-[var(--cpc-on-navy-muted)]">Internship</TableHead>
                <TableHead className="min-w-[12rem] text-xs text-[var(--cpc-on-navy-muted)]">Company</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Status</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Schedule</TableHead>
                <TableHead className="text-xs text-[var(--cpc-on-navy-muted)]">Hours</TableHead>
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
                    <TableCell className="py-4"><div className="h-6 w-28 rounded-md bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-40 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4"><div className="h-4 w-20 rounded bg-[var(--muted)]" /></TableCell>
                    <TableCell className="py-4">
                      <div className="ml-auto h-7 w-20 rounded-md bg-[var(--muted)]" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                deployments.map((deployment) => {
                  const rowBusy = busyId === deployment.id
                  const canAccept = deployment.status === "PENDING_ACCEPTANCE"
                  const canComplete = deployment.status === "DEPLOYED" || deployment.status === "IN_PROGRESS"
                  return (
                    <TableRow key={deployment.id} aria-busy={rowBusy} className={cn(rowBusy && "opacity-60")}>
                      <TableCell className="whitespace-normal">
                        <span className="block font-medium text-[var(--cpc-navy)]">
                          {fullName(deployment.studentProfile.user)}
                        </span>
                        <span className="mt-0.5 block text-xs text-[var(--cpc-slate)]">
                          {deployment.studentProfile.studentNumber}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-normal text-sm text-[var(--cpc-navy)]">
                        {deployment.internship.title}
                      </TableCell>
                      <TableCell className="whitespace-normal text-sm text-[var(--cpc-slate)]">
                        {deployment.company.name}
                      </TableCell>
                      <TableCell><DeploymentStatusChip status={deployment.status} /></TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {formatDate(deployment.startDate)} – {deployment.endDate ? formatDate(deployment.endDate) : "Open-ended"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[var(--cpc-slate)]">
                        {hoursLabel(deployment)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end whitespace-nowrap">
                          {canAccept ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={rowBusy || isLoading || busyId !== null}
                              onClick={() => openConfirm(deployment, "ACCEPT")}
                              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
                            >
                              {rowBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                              Accept
                            </Button>
                          ) : canComplete ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={rowBusy || isLoading || busyId !== null}
                              onClick={() => openConfirm(deployment, "COMPLETE")}
                              className="border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
                            >
                              {rowBusy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                              Complete
                            </Button>
                          ) : (
                            <span className="text-sm text-[var(--cpc-slate)]">—</span>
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
              {confirmAction === "ACCEPT" ? "Accept deployment" : "Complete deployment"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget
                ? confirmAction === "ACCEPT"
                  ? `Accept the deployment for ${fullName(confirmTarget.studentProfile.user)} at ${confirmTarget.company.name}. This cannot be undone.`
                  : `Mark the deployment for ${fullName(confirmTarget.studentProfile.user)} at ${confirmTarget.company.name} as complete. This cannot be undone.`
                : "Confirm this change to the deployment."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busyId !== null} onClick={closeConfirm}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busyId !== null}
              onClick={() => void runAction()}
              className="bg-[var(--cpc-navy)] text-[var(--cpc-navy-foreground)] hover:bg-[var(--cpc-navy)]/90"
            >
              {busyId !== null ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {confirmAction === "ACCEPT" ? "Accept deployment" : "Complete deployment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
