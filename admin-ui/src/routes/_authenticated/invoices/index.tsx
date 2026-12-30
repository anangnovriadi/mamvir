import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { Invoices } from '@/features/invoices'

const invoicesSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  status: z
    .enum(['unpaid', 'partial', 'paid', 'void'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/_authenticated/invoices/')({
  // tagihan semua pesanan, khusus admin
  beforeLoad: requireRole('admin'),
  validateSearch: invoicesSearchSchema,
  errorComponent: RouteErrorPage,
  component: Invoices,
})
