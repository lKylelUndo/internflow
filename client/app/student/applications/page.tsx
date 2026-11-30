import { Suspense } from "react"
import { Applications } from "@/components/features/student/applications/Applications"
import { ApplicationsSkeleton } from "@/components/features/student/applications/ApplicationsSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "My Applications",
  description: "Track your internship applications at Cordova Public College.",
}

export default function StudentApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsSkeleton />}>
      <Applications />
    </Suspense>
  )
}
