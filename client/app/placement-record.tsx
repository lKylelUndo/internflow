"use client"

import { useState } from "react"
import { CheckCircle2 } from "lucide-react"
import Logo from "@/components/common/layout/Logo"
import { cn } from "@/lib/utils"

/* Slightly brighter crest blue for the selected row, mixed from the landing
   field token so the highlight stays royal blue rather than near-black. */
const ACTIVE_ROW_FILL =
  "color-mix(in oklab, var(--cpc-blue-field) 68%, var(--cpc-blue-active))"

/* The handoffs the system actually records. Role, stage, action and the one
   plain-language detail shown for the selected row — no invented data. */
const PLACEMENT_RECORD = [
  {
    role: "Student",
    stage: "Application",
    action: "Submits the placement application",
    detail: "Applies with student number, year level, program, and contact details.",
  },
  {
    role: "Dean",
    stage: "Eligibility",
    action: "Verifies eligibility before placement",
    detail: "Verifies academic standing and required internship hours before placement.",
  },
  {
    role: "Administrator",
    stage: "Deployment",
    action: "Oversees deployments and account access",
    detail: "Assigns partner companies and manages institutional account access.",
  },
  {
    role: "Company supervisor",
    stage: "Evaluation",
    action: "Evaluates interns on site",
    detail: "Tracks on-site attendance and submits final internship evaluations.",
  },
] as const

/**
 * Hero visual: the placement record itself, drawn as an institutional
 * document. Each real handoff is a button; the selected row carries a gold
 * outline, a filled gold dot, and a matching note in the card footer.
 */
export default function PlacementRecord() {
  const [activeIndex, setActiveIndex] = useState(1)

  return (
    <div className="navy-surface flex min-h-[540px] flex-col rounded-2xl border border-[var(--cpc-gold-line)] px-6 py-8 sm:px-9 sm:py-10 lg:min-h-[600px]">
      <div className="flex items-center gap-4">
        <Logo size="md" badge priority />
        <div className="min-w-0">
          <p className="font-serif text-base font-semibold leading-snug text-[var(--cpc-on-navy)] sm:text-lg">
            Cordova Public College
          </p>
          <p className="mt-1 text-xs leading-snug text-[var(--cpc-on-navy-muted)]">
            Internship deployment and monitoring
          </p>
        </div>
      </div>

      <div className="mt-8 h-px w-full bg-[var(--cpc-gold)]/70" />

      <h2 className="mt-7 font-serif text-display-sm font-semibold tracking-tight text-[var(--cpc-on-navy)]">
        Placement record
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--cpc-on-navy-muted)]">
        Four roles, one record, from application to completion.
      </p>

      <ol className="mt-8">
        {PLACEMENT_RECORD.map((entry, index) => {
          const isActive = index === activeIndex
          return (
            <li key={entry.role} className="-mx-3 sm:-mx-4">
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-lg px-3 py-5 text-left transition-colors sm:px-4",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cpc-gold)]",
                  isActive
                    ? "outline outline-1 outline-[var(--cpc-gold)]"
                    : "hover:bg-[var(--cpc-on-navy)]/5"
                )}
                style={isActive ? { backgroundColor: ACTIVE_ROW_FILL } : undefined}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--cpc-gold)]",
                    isActive && "bg-[var(--cpc-gold)]"
                  )}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-snug text-[var(--cpc-on-navy)]">
                      {entry.role}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-[var(--cpc-on-navy-muted)]">
                      {entry.action}
                    </span>
                  </span>
                  <span className="shrink-0 font-serif text-sm leading-snug text-[var(--cpc-gold)] sm:text-right">
                    {entry.stage}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mt-auto pt-8">
        <div className="h-px w-full bg-[var(--cpc-gold)]/60" />
        <div className="mt-4 flex items-start justify-between gap-4">
          <p className="max-w-xs font-serif text-sm leading-relaxed text-[var(--cpc-on-navy-muted)]">
            {PLACEMENT_RECORD[activeIndex].detail}
          </p>
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cpc-gold)]"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  )
}
