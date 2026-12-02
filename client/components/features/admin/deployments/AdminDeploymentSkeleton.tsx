import { Skeleton } from "@/components/ui/skeleton"

const SUMMARY_CELLS = [0, 1, 2, 3, 4]
const TABLE_ROWS = [0, 1, 2, 3, 4]

/**
 * Server-safe fallback for the administrator deployment oversight page. It
 * mirrors the summary band, filter panel, and placement ledger without
 * inventing record data.
 */
export function AdminDeploymentSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading deployment oversight">
      <div>
        <div className="h-px w-16 bg-[var(--cpc-gold-line)]" />
        <div className="mt-5 h-3 w-24 rounded bg-[var(--muted)]" />
        <div className="mt-4 h-8 w-80 max-w-full rounded-md bg-[var(--muted)]" />
        <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 xl:grid-cols-5">
        {SUMMARY_CELLS.map((cell) => (
          <div key={cell} className="bg-card px-5 py-5">
            <Skeleton className="h-3 w-28 max-w-full" />
            <Skeleton className="mt-3 h-8 w-16" />
            <Skeleton className="mt-3 h-3 w-32 max-w-full" />
          </div>
        ))}
      </div>

      <div className="grid gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2">
        {[0, 1].map((cell) => (
          <div key={cell} className="space-y-3 bg-card px-5 py-5">
            <div className="flex items-baseline justify-between gap-4">
              <Skeleton className="h-4 w-44 max-w-full" />
              <Skeleton className="h-6 w-10 shrink-0" />
            </div>
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="h-10 border-b border-[var(--border)] bg-[var(--cpc-parchment)]" />
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
          {[0, 1, 2, 3].map((field) => (
            <div key={field} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      </div>

      <Skeleton className="h-4 w-64" />

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="min-w-[88rem]">
          <div className="grid grid-cols-9 gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3">
            {["Student", "Placement", "Department", "Supervisor", "Period", "Hours", "Reports", "Evaluation", "Status"].map((column) => (
              <Skeleton key={column} className="h-3 w-24 max-w-full" />
            ))}
          </div>
          {TABLE_ROWS.map((row) => (
            <div
              key={row}
              className="grid grid-cols-9 items-center gap-4 border-b border-[var(--border)] px-4 py-4 last:border-b-0"
            >
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-40 max-w-full" />
              </div>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((cell) => (
                <Skeleton key={cell} className="h-4 w-24 max-w-full" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
