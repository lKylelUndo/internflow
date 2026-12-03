import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Choose the account type that matches how you'll use InternFlow at Cordova Public College.",
  alternates: {
    canonical: "/signup",
  },
}

const ACCOUNT_TYPES = [
  {
    href: "/signup/student",
    title: "Student applicant",
    description: "Apply for an internship placement.",
  },
  {
    href: "/signup/dean",
    title: "Dean applicant",
    description: "Request a department account for eligibility review.",
  },
  {
    href: "/signup/supervisor",
    title: "Company supervisor applicant",
    description: "Join a partner company and evaluate interns on site.",
  },
] as const

/**
 * Public account-role chooser. A single restrained register of the three
 * application paths, inside the shared auth shell. Each row is one link; the
 * arrow is the only ornament, and no fourth role is offered here.
 */
export default function SignupPage() {
  return (
    <div className="w-full">
      <h1 className="font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-navy)] sm:text-display-lg">
        Choose an account
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--cpc-slate)]">
        Select the role that matches how you&apos;ll use InternFlow.
      </p>

      <ul className="mt-9 border-t border-[var(--border)]">
        {ACCOUNT_TYPES.map((account) => (
          <li key={account.href} className="border-b border-[var(--border)]">
            <Link
              href={account.href}
              className="group -mx-3 flex items-center justify-between gap-4 rounded-md px-3 py-5 transition-colors hover:bg-[var(--cpc-parchment)] focus-visible:bg-[var(--cpc-parchment)]"
            >
              <span className="min-w-0">
                <span className="block font-serif text-lg font-semibold tracking-tight text-[var(--cpc-navy)] transition-colors group-hover:text-[var(--cpc-crimson)] sm:text-xl">
                  {account.title}
                </span>
                <span className="mt-1.5 block text-sm leading-relaxed text-[var(--cpc-slate)]">
                  {account.description}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[var(--cpc-slate)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--cpc-crimson)]"
              />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs leading-relaxed text-[var(--cpc-slate)]">
        Administrator accounts are issued by the college.
      </p>

      <p className="mt-8 border-t border-[var(--border)] pt-6 text-sm text-[var(--cpc-slate)]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[var(--cpc-crimson)] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
