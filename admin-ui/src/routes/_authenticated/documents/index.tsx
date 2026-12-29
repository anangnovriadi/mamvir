import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { sortSearchSchema } from '@/lib/sort-search'
import { Documents } from '@/features/documents'
import { RouteErrorPage } from '@/features/errors/route-error-page'

const documentsSearchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  source: z
    .enum(['order_attachment', 'discussion', 'deliverable', 'payment_proof'])
    .optional()
    .catch(undefined),
  ...sortSearchSchema(['name', 'uploader', 'source', 'size', 'createdAt']),
})

export const Route = createFileRoute('/_authenticated/documents/')({
  // admin melihat semua dokumen; user hanya file di pesanannya (dibatasi API)
  validateSearch: documentsSearchSchema,
  errorComponent: RouteErrorPage,
  component: Documents,
})
