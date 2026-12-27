import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { MyServiceDetail } from '@/features/orders'

export const Route = createFileRoute('/_authenticated/my-services/$orderId')({
  beforeLoad: requireRole('user'),
  errorComponent: RouteErrorPage,
  component: MyServiceDetail,
})
