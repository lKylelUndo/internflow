import { Skeleton } from "@/components/ui/skeleton"

const ROWS = [0, 1, 2, 3]
const FILTERS = [0, 1, 2, 3]

const COLUMNS = [
  { label: "Student", width: "w-20" },
  { label: "Program", width: "w-20" },
  { label: "Year level", width: "w-20" },
  { label: "Eligibility", width: "w-20" },
  { label: "Verified", width: "w-20" },
  { label: "Actions", width: "w-28" },
] as const

/**
 * Server-safe Suspense fallback for the student eligibility page. Mirrors the
 * page header, segmented filter, and the six-column student table.
 */
export function StudentTableSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading student records">
      <div>
        <div className="h-px w-16 bg-[var(--cpc-gold-line)]" />
        <div className="mt-5 h-3 w-20 rounded bg-[var(--muted)]" />
        <div className="mt-4 h-8 w-72 max-w-full rounded-md bg-[var(--muted)]" />
        <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 rounded-lg border border-[var(--border)] p-1">
          {FILTERS.map((filter) => (
            <Skeleton key={filter} className="h-7 w-16" />
          ))}
        </div>
        <Skeleton className="h-4 w-56" />
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
        <div className="min-w-[56rem]">
          <div className="grid grid-cols-6 gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3">
            {COLUMNS.map((item) => (
              <div key={item.label} className={`h-3 ${item.width} rounded bg-[var(--muted)]`} />
            ))}
          </div>
          {ROWS.map((row) => (
            <div key={row} className="grid grid-cols-6 items-center gap-4 border-b border-[var(--border)] px-4 py-4 last:border-b-0">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-6 w-24 rounded-md" />
              <Skeleton className="h-4 w-20" />
              <div className="flex gap-2">
                <Skeleton className="h-7 w-24 rounded-md" />
                <Skeleton className="h-7 w-28 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
