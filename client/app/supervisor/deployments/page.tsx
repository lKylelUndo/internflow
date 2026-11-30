import { Suspense } from "react"
import { Deployments } from "@/components/features/supervisor/deployments/Deployments"
import { DeploymentsSkeleton } from "@/components/features/supervisor/deployments/DeploymentsSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Deployments",
  description: "Manage the interns assigned to your company at Cordova Public College.",
}

export default function SupervisorDeploymentsPage() {
  return (
    <Suspense fallback={<DeploymentsSkeleton />}>
      <Deployments />
    </Suspense>
  )
}
