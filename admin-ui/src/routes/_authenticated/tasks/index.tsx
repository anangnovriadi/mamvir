import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { sortSearchSchema } from '@/lib/sort-search'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { Tasks } from '@/features/tasks'

const tasksSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  status: z.enum(['todo', 'in_progress', 'done']).optional().catch(undefined),
  ...sortSearchSchema(['title', 'customer', 'dueDate', 'status']),
})

export const Route = createFileRoute('/_authenticated/tasks/')({
  // tugas admin (mentor) dari pesanan yang sudah lunas
  beforeLoad: requireRole('admin'),
  validateSearch: tasksSearchSchema,
  errorComponent: RouteErrorPage,
  component: Tasks,
})
