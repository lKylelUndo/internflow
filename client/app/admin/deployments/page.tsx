import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminDeploymentOverview } from "@/components/features/admin/deployments/AdminDeploymentOverview"
import { AdminDeploymentSkeleton } from "@/components/features/admin/deployments/AdminDeploymentSkeleton"

export const metadata: Metadata = {
  title: "Deployment Oversight",
  description: "Monitor internship placements, reports, and evaluations across every department at Cordova Public College.",
}

export default function AdminDeploymentsPage() {
  return (
    <Suspense fallback={<AdminDeploymentSkeleton />}>
      <AdminDeploymentOverview />
    </Suspense>
  )
}
