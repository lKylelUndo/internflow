import { Suspense } from "react"
import { ApplicationDetail } from "@/components/features/student/applications/ApplicationDetail"
import { ApplicationDetailSkeleton } from "@/components/features/student/applications/ApplicationDetailSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Application Detail",
  description: "Review one of your internship applications at Cordova Public College.",
}

export default async function StudentApplicationDetailPage({
  params,
}: {
  params: Promise<{ applicationId: string }>
}) {
  const { applicationId } = await params

  return (
    <Suspense fallback={<ApplicationDetailSkeleton />}>
      <ApplicationDetail applicationId={applicationId} />
    </Suspense>
  )
}
