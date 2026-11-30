import { Skeleton } from "@/components/ui/skeleton"

const LIST_ROWS = [0, 1, 2, 3]

export function InternshipsSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading internships">
      <div>
        <div className="h-px w-16 bg-[var(--cpc-gold)]" />
        <div className="mt-5 h-3 w-16 rounded bg-[var(--muted)]" />
        <div className="mt-4 h-9 w-64 max-w-full rounded-md bg-[var(--muted)]" />
        <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
        {LIST_ROWS.map((row) => (
          <div key={row} className="grid gap-4 border-b border-[var(--border)] px-5 py-6 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
            <div className="min-w-0 space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-5 w-72 max-w-full" />
              <Skeleton className="h-4 w-full max-w-xl" />
              <div className="flex flex-wrap items-center gap-4">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-5 w-16 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-8 w-28 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function InternshipDetailSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading internship details">
      <Skeleton className="h-4 w-28" />
      <div>
        <div className="h-px w-16 bg-[var(--cpc-gold)]" />
        <div className="mt-5 h-3 w-32 rounded bg-[var(--muted)]" />
        <div className="mt-4 h-9 w-80 max-w-full rounded-md bg-[var(--muted)]" />
        <div className="mt-4 h-4 w-full max-w-xl rounded bg-[var(--muted)]" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-xl border border-[var(--border)] bg-card px-6 py-5 lg:col-span-7">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-card lg:col-span-5">
          <div className="border-b border-[var(--border)] px-6 py-5">
            <Skeleton className="h-5 w-40" />
          </div>
          <div className="space-y-4 px-6 py-5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
          <div className="space-y-3 border-t border-[var(--border)] px-6 py-6">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
        </div>
      </div>
    </div>
  )
}
