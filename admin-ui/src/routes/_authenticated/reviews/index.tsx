import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { Reviews } from '@/features/reviews'

export const Route = createFileRoute('/_authenticated/reviews/')({
  // ulasan dari user, khusus admin
  beforeLoad: requireRole('admin'),
  validateSearch: z.object({
    page: z.number().int().min(1).optional().catch(undefined),
    pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
    rating: z.number().int().min(1).max(5).optional().catch(undefined),
  }),
  errorComponent: RouteErrorPage,
  component: Reviews,
})
