import { Suspense } from "react"
import { AdminAcademicSkeleton } from "@/components/features/admin/academic/AdminAcademicSkeleton"
import { AdminAcademicStructure } from "@/components/features/admin/academic/AdminAcademicStructure"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Academic Structure",
  description: "Manage the departments and programs that organize internship placement at Cordova Public College.",
}

export default function AdminAcademicPage() {
  return (
    <Suspense fallback={<AdminAcademicSkeleton />}>
      <AdminAcademicStructure />
    </Suspense>
  )
}
