import { Suspense } from "react"
import { Applications } from "@/components/features/supervisor/applications/Applications"
import { ApplicationsSkeleton } from "@/components/features/supervisor/applications/ApplicationsSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Applications",
  description: "Review internship applications for your company at Cordova Public College.",
}

export default function SupervisorApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsSkeleton />}>
      <Applications />
    </Suspense>
  )
}
