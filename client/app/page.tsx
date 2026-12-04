import Link from "next/link"
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Landmark,
  UserCog,
  type LucideIcon,
} from "lucide-react"
import Header from "@/components/common/layout/Header"
import Footer from "@/components/common/layout/Footer"
import PlacementRecord from "./placement-record"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "InternFlow — Cordova Public College",
  description:
    "Internship deployment and monitoring system for Cordova Public College, Cebu, Philippines. Students apply for placements, deans and company supervisors oversee internships, and administrators manage the workspace.",
  alternates: {
    canonical: "/",
  },
}

/* Four steps in their real order, with the role that signs each one off. */
const STEPS: {
  title: string
  body: string
  signOff: string
  icon: LucideIcon
}[] = [
  {
    title: "Apply",
    body: "Students submit their application with their student number, year level, program, and contact details.",
    signOff: "Student",
    icon: FileText,
  },
  {
    title: "Verify",
    body: "The dean reviews the application and confirms eligibility before any placement moves forward.",
    signOff: "Dean",
    icon: ClipboardCheck,
  },
  {
    title: "Deploy",
    body: "Approved students are placed with a partner company and assigned a company supervisor.",
    signOff: "Administrator",
    icon: Building2,
  },
  {
    title: "Monitor",
    body: "Supervisors evaluate the intern through the deployment while administrators keep the workspace in order.",
    signOff: "Supervisor",
    icon: Landmark,
  },
]

const ROLES: {
  title: string
  summary: string
  href: string
  action: string
  administrator?: boolean
  icon: LucideIcon
}[] = [
  {
    title: "Student",
    summary: "Apply for a placement, track your status, and keep internship hours on your college record.",
    href: "/signup/student",
    action: "Apply",
    icon: GraduationCap,
  },
  {
    title: "Dean",
    summary: "Verify eligibility and oversee the college side of each deployment.",
    href: "/signup/dean",
    action: "Apply",
    icon: ClipboardCheck,
  },
  {
    title: "Company supervisor",
    summary: "Host interns, guide them through the placement, and record your evaluation.",
    href: "/signup/supervisor",
    action: "Apply",
    icon: Building2,
  },
  {
    title: "Administrator",
    summary: "Manage accounts, departments, programs, and workspace settings.",
    href: "/login",
    action: "Sign in",
    administrator: true,
    icon: UserCog,
  },
]

/* Pale CPC blue wash for the process band and small role tiles. */
const BLUE_BAND = "var(--cpc-parchment)"
const BLUE_TILE = "var(--cpc-parchment)"

/* Counts already true of the system: four steps, four roles, one record. */
const SUMMARY = [
  { value: "4", label: "steps" },
  { value: "4", label: "roles" },
  { value: "1", label: "record" },
] as const

export default function Page() {
  return (
    <div id="top" className="flex min-h-svh flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero — asymmetric two columns: the promise left, the record right. */}
        <section className="mx-auto max-w-7xl px-6 pt-14 pb-20 sm:pt-16 lg:pt-20 lg:pb-28">
          <div className="animate-hero-in grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <div className="h-px w-16 bg-[var(--cpc-gold)]" />
              <h1 className="mt-6 font-serif text-[2.6rem] leading-[1.08] tracking-[-0.025em] text-[var(--cpc-navy)] text-balance sm:text-[3.25rem] lg:text-[3.75rem] xl:text-[4.25rem]">
                From application to completion, every internship hour accounted
                for.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--cpc-slate)] sm:text-lg">
                Students apply, deans verify eligibility, and company supervisors
                evaluate interns on site.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-12 bg-[var(--cpc-crimson)] px-7 text-sm font-medium text-[var(--cpc-crimson-foreground)] hover:bg-[var(--cpc-crimson)]/90"
                  )}
                >
                  Apply for an account
                </Link>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-12 border-[var(--cpc-navy)]/30 bg-card px-7 text-sm font-medium text-[var(--cpc-navy)] hover:bg-[var(--cpc-navy)] hover:text-[var(--cpc-navy-foreground)]"
                  )}
                >
                  Sign in to portal
                </Link>
              </div>

              <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-[var(--border)] pt-6 sm:gap-x-12">
                {SUMMARY.map((item) => (
                  <div key={item.label} className="flex items-baseline gap-2">
                    <dt className="font-serif text-2xl font-semibold leading-none text-[var(--cpc-navy)]">
                      {item.value}
                    </dt>
                    <dd className="text-sm text-[var(--cpc-slate)]">{item.label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="lg:col-span-5">
              <PlacementRecord />
            </div>
          </div>
        </section>

        {/* Process — four real steps, each with the role that signs it off. */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-y border-[var(--border)] py-20 sm:py-24 lg:py-28"
          style={{ backgroundColor: BLUE_BAND }}
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <div className="h-px w-16 bg-[var(--cpc-gold)]" />
              <h2 className="mt-5 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] sm:text-display-lg">
                How it works
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--cpc-slate)]">
                Four steps, in order. A placement does not move forward until
                the step before it is signed off.
              </p>
            </div>

            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => {
                const StepIcon = step.icon
                return (
                  <li
                    key={step.title}
                    className="flex h-full flex-col rounded-xl border border-[var(--border)] bg-card p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cpc-gold)] bg-[var(--cpc-parchment)] font-serif text-sm font-semibold text-[var(--cpc-navy)]">
                        {index + 1}
                      </span>
                      <StepIcon
                        className="h-5 w-5 text-[var(--cpc-navy)]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-7 font-serif text-xl font-semibold tracking-tight text-[var(--cpc-navy)]">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
                      {step.body}
                    </p>
                    <div className="mt-auto pt-7">
                      <div className="h-px w-10 bg-[var(--cpc-gold)]" />
                      <p className="mt-3 text-xs font-medium text-[var(--cpc-navy)]">
                        Sign-off: {step.signOff}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        {/* Roles — editorial rows: blue icon tile, name, purpose, real action. */}
        <section id="who-it-serves" className="scroll-mt-20 py-20 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-20">
              <div className="lg:col-span-4">
                <div className="h-px w-16 bg-[var(--cpc-gold)]" />
                <h2 className="mt-5 font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] sm:text-display-lg">
                  Who it serves
                </h2>
                <p className="mt-4 max-w-sm text-base leading-relaxed text-[var(--cpc-slate)]">
                  Four roles, one record, from application to completion.
                </p>
                <Link
                  href="/signup"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[var(--cpc-crimson)] transition-colors hover:underline"
                >
                  Apply for an account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <ul className="border-t border-[var(--border)] lg:col-span-8">
                {ROLES.map((role) => {
                  const RoleIcon = role.icon
                  return (
                    <li
                      key={role.title}
                      className="flex flex-col gap-4 border-b border-[var(--border)] py-7 sm:flex-row sm:items-start sm:gap-6"
                    >
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--cpc-navy)]"
                        style={{ backgroundColor: BLUE_TILE }}
                      >
                        <RoleIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-serif text-xl font-semibold tracking-tight text-[var(--cpc-navy)]">
                          {role.title}
                        </h3>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--cpc-slate)]">
                          {role.summary}
                        </p>
                      </div>
                      <Link
                        href={role.href}
                        aria-label={
                          role.administrator
                            ? "Sign in to the administrator workspace"
                            : `Apply as ${role.title.toLowerCase()}`
                        }
                        className={cn(
                          "self-start whitespace-nowrap text-sm font-medium transition-colors",
                          role.administrator
                            ? "text-[var(--cpc-navy)] hover:text-[var(--cpc-crimson)]"
                            : "text-[var(--cpc-crimson)] hover:underline"
                        )}
                      >
                        {role.action}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
