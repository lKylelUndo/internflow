"use client"

import DashboardPage, { formatMemberSince, humanizeAccountStatus } from "@/components/features/dashboard/DashboardPage"
import type { DashboardDetail } from "@/components/features/dashboard/DashboardPage"
import { useAuthContext } from "@/context/AuthContext"
import type { SupervisorProfile } from "@/services/auth.service"

const NEXT_STEPS: { title: string; body: string; href?: string }[] = [
  { title: "Applications", body: "Review applications from students interested in your company's internships.", href: "/supervisor/applications" },
  { title: "Deployments", body: "Accept placed interns and confirm when a deployment is complete.", href: "/supervisor/deployments" },
  { title: "Internships", body: "Post and manage the internship opportunities your company offers.", href: "/supervisor/internships" },
  { title: "Attendance", body: "Review attendance logs and verify the hours your interns rendered.", href: "/supervisor/attendance" },
  { title: "Reports", body: "Review weekly accomplishment reports and request revisions where needed.", href: "/supervisor/reports" },
  { title: "Evaluations", body: "Record and update your evaluation of each intern's work.", href: "/supervisor/evaluations" },
]

export function SupervisorDashboard() {
  const { user } = useAuthContext()
  const profile: SupervisorProfile | undefined = user?.supervisorProfile

  const details: DashboardDetail[] = [
    { label: "Company", value: profile?.company?.name ?? "Not assigned" },
    { label: "Position", value: profile?.position ?? "Not assigned" },
    { label: "Email", value: user?.email ?? "Not assigned" },
    { label: "Account status", value: humanizeAccountStatus(user?.accountStatus) },
    { label: "Member since", value: formatMemberSince(user?.createdAt) },
  ]

  return (
    <DashboardPage
      roleLabel="Company Supervisor"
      title="Supervisor workspace"
      description="Company-side hosting and evaluation of interns from Cordova Public College."
      details={details}
      nextSteps={NEXT_STEPS}
    />
  )
}
