import { Suspense } from "react"
import { StudentDeployment } from "@/components/features/student/deployment/StudentDeployment"
import { StudentDeploymentSkeleton } from "@/components/features/student/deployment/StudentDeploymentSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "My Deployment",
  description: "Your internship placement, attendance, weekly reports, and supervisor evaluation at Cordova Public College.",
}

export default function StudentDeploymentPage() {
  return (
    <Suspense fallback={<StudentDeploymentSkeleton />}>
      <StudentDeployment />
    </Suspense>
  )
}
