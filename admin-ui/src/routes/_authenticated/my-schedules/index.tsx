import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { MySchedules } from '@/features/my-schedules'

export const Route = createFileRoute('/_authenticated/my-schedules/')({
  // sesi Tutoring & Asistensi milik user (role user)
  beforeLoad: requireRole('user'),
  errorComponent: RouteErrorPage,
  component: MySchedules,
})
