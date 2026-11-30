import { Suspense } from "react"
import { InternshipDetail } from "@/components/features/student/internships/InternshipDetail"
import { InternshipDetailSkeleton } from "@/components/features/student/internships/InternshipSkeletons"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Internship details",
  description: "Review an internship placement and apply through InternFlow at Cordova Public College.",
}

export default async function StudentInternshipDetailPage({
  params,
}: {
  params: Promise<{ internshipId: string }>
}) {
  const { internshipId } = await params

  return (
    <Suspense fallback={<InternshipDetailSkeleton />}>
      <InternshipDetail internshipId={internshipId} />
    </Suspense>
  )
}
