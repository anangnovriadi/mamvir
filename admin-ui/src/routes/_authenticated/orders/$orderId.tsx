import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { AdminOrderDetail } from '@/features/orders'

export const Route = createFileRoute('/_authenticated/orders/$orderId')({
  beforeLoad: requireRole('admin'),
  errorComponent: RouteErrorPage,
  component: AdminOrderDetail,
})
