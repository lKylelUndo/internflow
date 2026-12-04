import Link from "next/link"
import Logo from "@/components/common/layout/Logo"

const EXPLORE_LINKS = [
  { href: "/#top", label: "Home" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#who-it-serves", label: "Who it serves" },
] as const

const ACCESS_LINKS = [
  { href: "/login", label: "Sign in" },
  { href: "/signup/student", label: "Student application" },
  { href: "/signup/dean", label: "Dean application" },
  { href: "/signup/supervisor", label: "Company supervisor application" },
] as const

/**
 * Public institutional footer on a strong CPC-blue field. The college identity
 * carries the block; Explore and Access stay quiet beside it. Only links that
 * resolve. Not rendered on auth pages.
 */
export default function Footer() {
  return (
    <footer className="navy-surface border-t-2 border-[var(--cpc-gold-line)]">
      <div className="mx-auto max-w-7xl px-6 pt-16 pb-8 sm:px-8 sm:pt-20">
        <div className="grid gap-12 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-5">
            <Link
              href="/#top"
              aria-label="InternFlow home"
              className="inline-flex items-center gap-4 rounded-lg"
            >
              <Logo size="md" badge />
              <span className="flex flex-col leading-tight">
                <span className="font-serif text-display-md font-semibold tracking-tight text-[var(--cpc-on-navy)]">
                  InternFlow
                </span>
                <span className="mt-1 text-sm text-[var(--cpc-on-navy-muted)]">
                  Cordova Public College
                </span>
              </span>
            </Link>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-[var(--cpc-on-navy-muted)]">
              The college&rsquo;s internship deployment and monitoring portal,
              connecting students, deans, company supervisors, and administrators
              in one institutional record.
            </p>
          </div>

          <nav aria-label="Explore" className="md:col-span-2">
            <h2 className="font-serif text-base font-semibold text-[var(--cpc-on-navy)]">
              Explore
            </h2>
            <ul className="mt-5 space-y-3">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-[var(--cpc-on-navy-muted)] transition-colors hover:text-[var(--cpc-on-navy)] hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Access" className="md:col-span-2">
            <h2 className="font-serif text-base font-semibold text-[var(--cpc-on-navy)]">
              Access
            </h2>
            <ul className="mt-5 space-y-3">
              {ACCESS_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-[var(--cpc-on-navy-muted)] transition-colors hover:text-[var(--cpc-on-navy)] hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-3">
            <h2 className="font-serif text-base font-semibold text-[var(--cpc-on-navy)]">
              College
            </h2>
            <address className="mt-5 text-sm leading-relaxed text-[var(--cpc-on-navy-muted)] not-italic">
              Gabi, Cordova
              <br />
              Cebu, Philippines
            </address>
          </div>
        </div>

        <div className="mt-12 h-px w-full bg-[var(--cpc-gold)]/40" />
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-[var(--cpc-on-navy-muted)]">
            &copy; {new Date().getFullYear()} Cordova Public College. All rights
            reserved.
          </p>
          <Link
            href="/#top"
            className="self-start rounded-sm text-xs text-[var(--cpc-on-navy-muted)] transition-colors hover:text-[var(--cpc-on-navy)] hover:underline sm:self-auto"
          >
            Back to top
          </Link>
        </div>
      </div>
    </footer>
  )
}
