import { Skeleton } from "@/components/ui/skeleton"

/** Server-safe Suspense fallback that mirrors the deployment workspace layout. */
export function StudentDeploymentSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading deployment workspace">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div>
          <div className="h-px w-16 bg-[var(--cpc-gold)]" />
          <div className="mt-5 h-3 w-14 rounded bg-[var(--muted)]" />
          <div className="mt-4 h-8 w-64 max-w-full rounded-md bg-[var(--muted)]" />
          <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
        </div>
        <Skeleton className="h-9 w-28 self-start rounded-lg" />
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-5 py-5">
          <div className="h-3 w-28 rounded bg-[var(--muted)]" />
          <div className="mt-3 h-6 w-56 max-w-full rounded-md bg-[var(--muted)]" />
          <div className="mt-2 h-4 w-40 max-w-full rounded bg-[var(--muted)]" />
        </div>
        <div className="grid gap-6 p-5 lg:grid-cols-[1fr_17rem]">
          <div className="grid gap-5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item}>
                <div className="h-3 w-20 rounded bg-[var(--muted)]" />
                <div className="mt-2 h-4 w-36 max-w-full rounded bg-[var(--muted)]" />
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--cpc-parchment)]/50 p-4">
            <div className="h-3 w-24 rounded bg-[var(--muted)]" />
            <div className="mt-3 h-8 w-32 rounded-md bg-[var(--muted)]" />
            <div className="mt-4 h-1.5 w-full rounded-full bg-[var(--muted)]" />
            <div className="mt-3 h-3 w-28 rounded bg-[var(--muted)]" />
          </div>
        </div>
      </div>

      {[0, 1].map((section) => (
        <section key={section} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="h-5 w-40 rounded-md bg-[var(--muted)]" />
              <div className="mt-2 h-3 w-72 max-w-full rounded bg-[var(--muted)]" />
            </div>
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-card">
            {[0, 1, 2].map((row) => (
              <div key={row} className="grid gap-4 px-5 py-4 sm:grid-cols-[9rem_1fr_auto] sm:items-center">
                <div className="h-5 w-24 rounded bg-[var(--muted)]" />
                <div>
                  <div className="h-4 w-40 max-w-full rounded bg-[var(--muted)]" />
                  <div className="mt-2 h-3 w-64 max-w-full rounded bg-[var(--muted)]" />
                </div>
                <Skeleton className="h-7 w-16 rounded-md" />
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        <div className="border-b border-[var(--border)] bg-[var(--cpc-parchment)] px-5 py-4">
          <div className="h-5 w-48 rounded-md bg-[var(--muted)]" />
        </div>
        <div className="space-y-4 p-5">
          <div className="h-3 w-24 rounded bg-[var(--muted)]" />
          <div className="h-8 w-20 rounded-md bg-[var(--muted)]" />
          <div className="h-1.5 w-full rounded-full bg-[var(--muted)]" />
        </div>
      </div>
    </div>
  )
}
