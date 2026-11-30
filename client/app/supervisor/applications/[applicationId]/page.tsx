import { Suspense } from "react"
import { ApplicationDetail } from "@/components/features/supervisor/applications/ApplicationDetail"
import { ApplicationDetailSkeleton } from "@/components/features/supervisor/applications/ApplicationDetailSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Application review",
  description: "Review a student internship application for your company at Cordova Public College.",
}

export default async function SupervisorApplicationDetailPage({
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
