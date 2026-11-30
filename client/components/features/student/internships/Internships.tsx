"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Inbox, RotateCw, TriangleAlert } from "lucide-react"
import { InternshipsSkeleton } from "@/components/features/student/internships/InternshipSkeletons"
import { errorMessage, formatDeadline } from "@/components/features/student/internships/internshipHelpers"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { internshipService, type Internship } from "@/services/internship.service"

function slotsLabel(slots: number): string {
  return `${slots} ${slots === 1 ? "slot" : "slots"}`
}

/**
 * Student internship listings. Every row comes from the live student
 * internship endpoint, which already limits results to open placements in the
 * signed-in student's department.
 */
export function Internships() {
  const [internships, setInternships] = useState<Internship[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await internshipService.listStudentInternships()
        if (cancelled) return
        if (response.status !== "success") {
          setInternships([])
          setError(response.message || "Could not load internships.")
          return
        }
        setInternships(response.data?.internships ?? [])
      } catch (caught) {
        if (cancelled) return
        setInternships([])
        setError(errorMessage(caught, "Could not load internships."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  if (isLoading) {
    return <InternshipsSkeleton />
  }

  return (
    <div className="space-y-8">
      <header>
        <div className="h-px w-16 bg-[var(--cpc-gold)]" />
        <p className="mt-5 text-sm font-medium text-[var(--cpc-navy)]">Student</p>
        <h1 className="mt-3 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] text-balance sm:text-display-lg">
          Internships
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--cpc-slate)]">
          Browse open placements from partner companies in your department. Open a listing to read the full details and apply.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-crimson)]">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            Couldn&apos;t load internships
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-6 border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)]"
            )}
          >
            Try again
          </button>
        </div>
      ) : internships.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-card px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cpc-parchment)] text-[var(--cpc-slate)]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
            No internships available yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cpc-slate)]">
            There are no open placements for your department right now. Check back after the internship office publishes new listings.
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh listings
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[var(--cpc-slate)]">
              {internships.length} open {internships.length === 1 ? "placement" : "placements"} in your department
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex items-center gap-2 text-xs font-medium text-[var(--cpc-crimson)] transition-colors hover:underline"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          </div>

          <ul className="overflow-hidden rounded-xl border border-[var(--border)] bg-card">
            {internships.map((internship) => (
              <li key={internship.id} className="grid gap-4 border-b border-[var(--border)] px-5 py-6 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8 sm:px-6">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--cpc-slate)]">{internship.company.name}</p>
                  <h2 className="mt-1.5 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-navy)]">
                    {internship.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-[var(--cpc-slate)]">
                    {internship.description}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span className="text-xs text-[var(--cpc-slate)]">
                      Deadline <span className="font-medium text-[var(--cpc-navy)]">{formatDeadline(internship.deadline)}</span>
                    </span>
                    <Badge variant="outline" className="rounded-md border-[var(--border)] bg-[var(--cpc-parchment)] text-[var(--cpc-navy)]">
                      {slotsLabel(internship.slots)}
                    </Badge>
                  </div>
                </div>
                <Link
                  href={`/student/internships/${internship.id}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "justify-self-start border-[var(--cpc-navy)]/30 text-[var(--cpc-navy)] sm:justify-self-end"
                  )}
                >
                  View details
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
