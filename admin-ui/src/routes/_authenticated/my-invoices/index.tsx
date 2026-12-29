import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { MyInvoices } from '@/features/my-invoices'

const myInvoicesSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  status: z
    .enum(['unpaid', 'partial', 'paid', 'void'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/_authenticated/my-invoices/')({
  // tagihan dari pesanan milik user
  beforeLoad: requireRole('user'),
  validateSearch: myInvoicesSearchSchema,
  errorComponent: RouteErrorPage,
  component: MyInvoices,
})
