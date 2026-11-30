import { Suspense } from "react"
import { DeanStudents } from "@/components/features/dean/students/DeanStudents"
import { StudentTableSkeleton } from "@/components/features/dean/students/StudentTableSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Student Eligibility",
  description: "Review student eligibility for InternFlow at Cordova Public College.",
}

export default function DeanStudentsPage() {
  return (
    <Suspense fallback={<StudentTableSkeleton />}>
      <DeanStudents />
    </Suspense>
  )
}
