import { Skeleton } from "@/components/ui/skeleton"

const SUMMARY_CELLS = [0, 1, 2, 3]
const MONITORING_CELLS = [0, 1]
const TABLE_ROWS = [0, 1, 2, 3]
const TABLE_COLUMNS = ["Student", "Placement", "Supervisor", "Hours", "Reports", "Evaluation", "Action"]

/** Server-safe Suspense fallback for the dean progress and evaluation review page. */
export function ProgressSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading placement progress">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <Skeleton className="mt-5 h-3 w-16" />
          <Skeleton className="mt-4 h-8 w-80 max-w-full rounded-md" />
          <Skeleton className="mt-4 h-4 w-full max-w-xl" />
        </div>
        <Skeleton className="h-4 w-20 self-start" />
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 xl:grid-cols-4">
        {SUMMARY_CELLS.map((cell) => (
          <div key={cell} className="bg-card px-5 py-5">
            <Skeleton className="h-3 w-32 max-w-full" />
            <Skeleton className="mt-3 h-8 w-16" />
            <Skeleton className="mt-3 h-3 w-36 max-w-full" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2">
        {MONITORING_CELLS.map((cell) => (
          <div key={cell} className="bg-card px-5 py-5">
            <div className="flex items-baseline justify-between gap-4">
              <Skeleton className="h-4 w-44 max-w-full" />
              <Skeleton className="h-6 w-10 shrink-0" />
            </div>
            <Skeleton className="mt-3 h-3 w-56 max-w-full" />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-9 w-48 rounded-lg" />
        <Skeleton className="h-4 w-40" />
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="min-w-[68rem]">
          <div className="grid grid-cols-7 gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3">
            {TABLE_COLUMNS.map((column) => (
              <Skeleton key={column} className="h-3 w-24 max-w-full" />
            ))}
          </div>
          {TABLE_ROWS.map((row) => (
            <div key={row} className="grid grid-cols-7 items-center gap-4 border-b border-[var(--border)] px-4 py-4 last:border-b-0">
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-40 max-w-full" />
              </div>
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-36 max-w-full" />
              </div>
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-28 max-w-full" />
                <Skeleton className="h-3 w-24 max-w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-1.5 w-24" />
              </div>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-6 w-24 rounded-md" />
              <div className="flex justify-end">
                <Skeleton className="h-7 w-16 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
