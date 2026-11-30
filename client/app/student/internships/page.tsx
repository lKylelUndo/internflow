import { Suspense } from "react"
import { Internships } from "@/components/features/student/internships/Internships"
import { InternshipsSkeleton } from "@/components/features/student/internships/InternshipSkeletons"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Internships",
  description: "Browse open internship placements in your department at Cordova Public College.",
}

export default function StudentInternshipsPage() {
  return (
    <Suspense fallback={<InternshipsSkeleton />}>
      <Internships />
    </Suspense>
  )
}
