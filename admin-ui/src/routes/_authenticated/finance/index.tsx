import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { sortSearchSchema } from '@/lib/sort-search'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { Finance } from '@/features/finance'

const financeSearchSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  type: z.enum(['income', 'expense']).optional().catch(undefined),
  ...sortSearchSchema(['description', 'category', 'date', 'amount']),
})

export const Route = createFileRoute('/_authenticated/finance/')({
  // laporan keuangan hanya untuk tim internal
  beforeLoad: requireRole('admin'),
  validateSearch: financeSearchSchema,
  errorComponent: RouteErrorPage,
  component: Finance,
})
