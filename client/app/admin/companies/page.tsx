import { Suspense } from "react"
import { AdminDirectorySkeleton } from "@/components/features/admin/AdminDirectorySkeleton"
import { AdminCompanyDirectory } from "@/components/features/admin/companies/AdminCompanyDirectory"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Company Directory",
  description: "Administrator directory of partner companies for InternFlow at Cordova Public College.",
}

const COLUMNS = ["Company", "Department", "Contact", "Supervisors", "Internships", "Status"]

export default function AdminCompaniesPage() {
  return (
    <Suspense
      fallback={
        <AdminDirectorySkeleton
          columns={COLUMNS}
          filterCount={3}
          label="Loading company directory"
        />
      }
    >
      <AdminCompanyDirectory />
    </Suspense>
  )
}
