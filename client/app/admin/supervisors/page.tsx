import { Suspense } from "react"
import { AdminDirectorySkeleton } from "@/components/features/admin/AdminDirectorySkeleton"
import { AdminSupervisorDirectory } from "@/components/features/admin/supervisors/AdminSupervisorDirectory"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Supervisor Directory",
  description: "Administrator directory of company supervisors for InternFlow at Cordova Public College.",
}

const COLUMNS = ["Supervisor", "Company", "Department", "Contact", "Added", "Status"]

export default function AdminSupervisorsPage() {
  return (
    <Suspense
      fallback={
        <AdminDirectorySkeleton
          columns={COLUMNS}
          filterCount={4}
          label="Loading supervisor directory"
        />
      }
    >
      <AdminSupervisorDirectory />
    </Suspense>
  )
}
