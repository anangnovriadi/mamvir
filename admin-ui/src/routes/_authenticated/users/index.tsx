import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { Users } from '@/features/users'

const usersSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  sortBy: z.enum(['name', 'email', 'createdAt']).optional().catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/users/')({
  // daftar user khusus admin internal
  beforeLoad: requireRole('admin'),
  validateSearch: usersSearchSchema,
  errorComponent: RouteErrorPage,
  component: Users,
})
