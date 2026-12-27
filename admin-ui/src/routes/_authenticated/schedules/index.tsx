import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { Schedules } from '@/features/schedules'

const schedulesSearchSchema = z.object({
  // bulan yang ditampilkan, format yyyy-MM
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/_authenticated/schedules/')({
  // jadwal sesi, khusus admin (sekaligus mentor)
  beforeLoad: requireRole('admin'),
  validateSearch: schedulesSearchSchema,
  errorComponent: RouteErrorPage,
  component: Schedules,
})
