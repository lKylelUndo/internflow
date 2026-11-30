import { Skeleton } from "@/components/ui/skeleton"

const ROWS = [0, 1, 2, 3] as const

const COLUMNS = [
  { key: "title", width: "w-32" },
  { key: "slots", width: "w-16" },
  { key: "deadline", width: "w-28" },
  { key: "status", width: "w-20" },
  { key: "actions", width: "w-36" },
] as const

/** Server-safe Suspense fallback for the supervisor internships list. */
export function InternshipsSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading internships">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <div className="mt-5 h-3 w-36 rounded bg-[var(--muted)]" />
          <div className="mt-4 h-8 w-64 max-w-full rounded-md bg-[var(--muted)]" />
          <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
        </div>
        <div className="flex gap-4 self-start">
          <Skeleton className="h-7 w-20 rounded-md" />
          <Skeleton className="h-7 w-32 rounded-md" />
        </div>
      </div>

      <Skeleton className="h-4 w-28" />

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-card">
        <div className="min-w-[56rem]">
          <div className="grid grid-cols-5 gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3">
            {COLUMNS.map((column) => (
              <div key={column.key} className={`h-3 ${column.width} rounded bg-[var(--muted)]`} />
            ))}
          </div>
          {ROWS.map((row) => (
            <div key={row} className="grid grid-cols-5 items-center gap-4 border-b border-[var(--border)] px-4 py-4 last:border-b-0">
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-6 w-20 rounded-md" />
              <div className="flex justify-end gap-2">
                <Skeleton className="h-7 w-16 rounded-md" />
                <Skeleton className="h-7 w-20 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
