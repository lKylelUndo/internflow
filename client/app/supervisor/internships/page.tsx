import { Suspense } from "react"
import { Internships } from "@/components/features/supervisor/internships/Internships"
import { InternshipsSkeleton } from "@/components/features/supervisor/internships/InternshipsSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Internships",
  description: "Manage the internship placements hosted by your company at Cordova Public College.",
}

export default function SupervisorInternshipsPage() {
  return (
    <Suspense fallback={<InternshipsSkeleton />}>
      <Internships />
    </Suspense>
  )
}
