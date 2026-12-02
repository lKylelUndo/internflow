"use client"

import DashboardPage, { humanizeAccountStatus, humanizeLabel } from "@/components/features/dashboard/DashboardPage"
import type { DashboardDetail } from "@/components/features/dashboard/DashboardPage"
import { useAuthContext } from "@/context/AuthContext"
import type { User } from "@/services/auth.service"

const NEXT_STEPS: { title: string; body: string; href?: string }[] = [
  {
    title: "Browse internships",
    body: "See open placements in your department and apply for the ones that interest you.",
    href: "/student/internships",
  },
  {
    title: "Your applications",
    body: "Follow each application from pending through to approval.",
    href: "/student/applications",
  },
  {
    title: "Deployment and hours",
    body: "Your deployment details and hour log will appear here once a placement is active.",
    href: "/student/deployment",
  },
  {
    title: "Supervisor evaluation",
    body: "Your supervisor's evaluation stays with the placement record.",
    href: "/student/deployment#evaluation",
  },
]

export function StudentDashboard() {
  const { user } = useAuthContext()
  const profile = (user as User & { studentProfile?: { studentNumber: string; yearLevel: number; eligibilityStatus: string; program: { name: string }; department: { name: string } } })?.studentProfile

  const details: DashboardDetail[] = [
    { label: "Student number", value: profile?.studentNumber ?? "Not assigned" },
    { label: "Year level", value: profile?.yearLevel != null ? String(profile.yearLevel) : "Not assigned" },
    { label: "Program", value: profile?.program?.name ?? "Not assigned" },
    { label: "Department", value: profile?.department?.name ?? "Not assigned" },
    { label: "Eligibility status", value: humanizeLabel(profile?.eligibilityStatus) },
    { label: "Account status", value: humanizeAccountStatus(user?.accountStatus) },
  ]

  return (
    <DashboardPage
      roleLabel="Student"
      title="Student workspace"
      description="Your internship placement record at Cordova Public College."
      details={details}
      nextSteps={NEXT_STEPS}
    />
  )
}
