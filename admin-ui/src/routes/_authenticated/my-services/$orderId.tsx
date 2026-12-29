import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { MyServiceDetail } from '@/features/orders'

// Midtrans menambahkan order_id, status_code, dan transaction_status saat kembali dari halaman bayar
const myServiceSearchSchema = z.object({
  order_id: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/my-services/$orderId')({
  beforeLoad: requireRole('user'),
  validateSearch: myServiceSearchSchema,
  errorComponent: RouteErrorPage,
  component: MyServiceDetail,
})
