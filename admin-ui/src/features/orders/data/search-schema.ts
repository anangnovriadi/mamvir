import z from 'zod'
import { sortSearchSchema } from '@/lib/sort-search'

export const ordersSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  status: z
    .enum(['pending', 'in_progress', 'completed', 'cancelled'])
    .optional()
    .catch(undefined),
  ...sortSearchSchema(['service', 'customer', 'createdAt', 'amount', 'status']),
})
