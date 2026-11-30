import { Suspense } from "react"
import { Reports } from "@/components/features/supervisor/reports/Reports"
import { ReportsSkeleton } from "@/components/features/supervisor/reports/ReportsSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Reports",
  description: "Review weekly accomplishment reports submitted by your interns at Cordova Public College.",
}

export default function SupervisorReportsPage() {
  return (
    <Suspense fallback={<ReportsSkeleton />}>
      <Reports />
    </Suspense>
  )
}
