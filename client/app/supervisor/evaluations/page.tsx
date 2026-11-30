import { Suspense } from "react"
import { Evaluations } from "@/components/features/supervisor/evaluations/Evaluations"
import { EvaluationsSkeleton } from "@/components/features/supervisor/evaluations/EvaluationsSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Evaluations",
  description: "Record and review intern performance evaluations at Cordova Public College.",
}

export default function SupervisorEvaluationsPage() {
  return (
    <Suspense fallback={<EvaluationsSkeleton />}>
      <Evaluations />
    </Suspense>
  )
}
