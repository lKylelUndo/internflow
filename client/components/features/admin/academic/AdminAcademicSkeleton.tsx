import { Skeleton } from "@/components/ui/skeleton"

const TOTALS = [0, 1, 2, 3]
const CARDS = [0, 1]
const ROWS = [0, 1]

/**
 * Server-safe Suspense fallback for the academic structure workspace. It
 * mirrors the header, compact totals strip, and department cards without
 * inventing any record data.
 */
export function AdminAcademicSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading academic structure">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div className="min-w-0">
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <Skeleton className="mt-5 h-4 w-24" />
          <Skeleton className="mt-4 h-9 w-72 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-lg" />
        </div>
        <Skeleton className="h-9 w-36 self-start" />
      </header>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
        {TOTALS.map((item) => (
          <div key={item} className="min-w-0 bg-card px-4 py-4 sm:px-5">
            <Skeleton className="h-3 w-20 max-w-full" />
            <Skeleton className="mt-3 h-7 w-12" />
          </div>
        ))}
      </div>

      <div className="space-y-5">
        {CARDS.map((card) => (
          <section key={card} className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
            <div className="flex flex-col gap-4 border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-5">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Skeleton className="h-6 w-12" />
                  <Skeleton className="h-6 w-44 max-w-full" />
                </div>
                <Skeleton className="h-3 w-full max-w-sm" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-7 w-28" />
                <Skeleton className="h-7 w-32" />
                <Skeleton className="h-7 w-36" />
              </div>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {ROWS.map((row) => (
                <div key={row} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Skeleton className="h-5 w-12" />
                      <Skeleton className="h-4 w-40 max-w-full" />
                    </div>
                    <Skeleton className="h-3 w-36 max-w-full" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-7 w-14" />
                    <Skeleton className="h-7 w-14" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
