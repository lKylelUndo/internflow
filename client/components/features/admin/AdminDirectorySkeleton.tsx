import { Skeleton } from "@/components/ui/skeleton"

const ROWS = [0, 1, 2, 3]

interface AdminDirectorySkeletonProps {
  columns: readonly string[]
  filterCount: number
  label: string
}

/**
 * Server-safe Suspense fallback shared by the administrator directories. It
 * mirrors the header, filter panel, count line, and six-column ledger table
 * without inventing any record data.
 */
export function AdminDirectorySkeleton({
  columns,
  filterCount,
  label,
}: AdminDirectorySkeletonProps) {
  return (
    <div className="space-y-8" role="status" aria-label={label}>
      <div>
        <div className="h-px w-16 bg-[var(--cpc-gold-line)]" />
        <div className="mt-5 h-3 w-24 rounded bg-[var(--muted)]" />
        <div className="mt-4 h-8 w-72 max-w-full rounded-md bg-[var(--muted)]" />
        <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="h-10 border-b border-[var(--border)] bg-[var(--cpc-parchment)]" />
        <div className={`grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 ${filterCount === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
          {Array.from({ length: filterCount }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      </div>

      <Skeleton className="h-4 w-56" />

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="min-w-[66rem]">
          <div className="grid grid-cols-6 gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-3">
            {columns.map((column) => (
              <Skeleton key={column} className="h-3 w-24 max-w-full" />
            ))}
          </div>
          {ROWS.map((row) => (
            <div
              key={row}
              className="grid grid-cols-6 items-center gap-4 border-b border-[var(--border)] px-4 py-4 last:border-b-0"
            >
              <div className="min-w-0 space-y-2">
                <Skeleton className="h-4 w-32 max-w-full" />
                <Skeleton className="h-3 w-40 max-w-full" />
              </div>
              {columns.slice(1).map((column) => (
                <Skeleton key={column} className="h-4 w-24 max-w-full" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
