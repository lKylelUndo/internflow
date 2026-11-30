import { Suspense } from "react"
import { Attendance } from "@/components/features/supervisor/attendance/Attendance"
import { AttendanceSkeleton } from "@/components/features/supervisor/attendance/AttendanceSkeleton"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Attendance",
  description: "Verify internship hour logs submitted by students at Cordova Public College.",
}

export default function SupervisorAttendancePage() {
  return (
    <Suspense fallback={<AttendanceSkeleton />}>
      <Attendance />
    </Suspense>
  )
}
