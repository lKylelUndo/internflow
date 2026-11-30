import { Skeleton } from "@/components/ui/skeleton"

const ROWS = [0, 1, 2, 3] as const

/** Server-safe Suspense fallback for the single application detail page. */
export function ApplicationDetailSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading application">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <div className="mt-5 h-3 w-16 rounded bg-[var(--muted)]" />
          <div className="mt-4 h-8 w-80 max-w-full rounded-md bg-[var(--muted)]" />
          <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
        </div>
        <div className="flex shrink-0 items-center gap-4 self-start">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-6">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-6 w-72 max-w-full" />
          <Skeleton className="mt-3 h-4 w-40" />
          <div className="mt-8 grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
            {ROWS.map((row) => (
              <div key={row} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-5">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-3/4" />
        </div>
      </div>
    </div>
  )
}
