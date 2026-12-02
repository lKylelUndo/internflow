import { Suspense } from "react"
import { Progress } from "@/components/features/dean/progress/Progress"
import { ProgressSkeleton } from "@/components/features/dean/progress/ProgressSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Progress",
  description: "Monitor placement progress and review supervisor evaluations at Cordova Public College.",
}

export default function DeanProgressPage() {
  return (
    <Suspense fallback={<ProgressSkeleton />}>
      <Progress />
    </Suspense>
  )
}
