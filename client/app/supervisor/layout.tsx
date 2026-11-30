import PortalShell from "@/components/common/layout/PortalShell"
import { AuthGuard } from "@/components/features/auth/AuthGuard"
import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Supervisor Dashboard",
  description: "Company supervisor dashboard for InternFlow at Cordova Public College.",
}

const NAV_ITEMS: { href: string; label: string }[] = [
  { href: "/supervisor/dashboard", label: "Dashboard" },
  { href: "/supervisor/applications", label: "Applications" },
  { href: "/supervisor/deployments", label: "Deployments" },
  { href: "/supervisor/internships", label: "Internships" },
  { href: "/supervisor/attendance", label: "Attendance" },
  { href: "/supervisor/reports", label: "Reports" },
  { href: "/supervisor/evaluations", label: "Evaluations" },
]

export default function SupervisorRootLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard mode="COMPANY_SUPERVISOR">
      <PortalShell roleLabel="Company Supervisor" navItems={NAV_ITEMS}>{children}</PortalShell>
    </AuthGuard>
  )
}
