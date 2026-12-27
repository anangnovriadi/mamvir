import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { AdminOrders } from '@/features/orders'
import { ordersSearchSchema } from '@/features/orders/data/search-schema'

export const Route = createFileRoute('/_authenticated/orders/')({
  // semua pesanan, untuk admin (sekaligus mentor)
  beforeLoad: requireRole('admin'),
  validateSearch: ordersSearchSchema,
  errorComponent: RouteErrorPage,
  component: AdminOrders,
})
