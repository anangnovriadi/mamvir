import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { MyServices } from '@/features/orders'
import { ordersSearchSchema } from '@/features/orders/data/search-schema'

export const Route = createFileRoute('/_authenticated/my-services/')({
  // layanan yang dipesan mahasiswa (role user)
  beforeLoad: requireRole('user'),
  validateSearch: ordersSearchSchema,
  errorComponent: RouteErrorPage,
  component: MyServices,
})
