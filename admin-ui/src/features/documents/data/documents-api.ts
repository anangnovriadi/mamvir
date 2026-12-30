import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { type UserRole } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { fetchDocumentBlob } from '@/lib/files'

export type DocumentSource =
  'order_attachment' | 'discussion' | 'deliverable' | 'payment_proof'

/** Ringkas: lampiran di diskusi dan detail pesanan. */
export type DocumentFile = {
  id: string
  name: string
  mimeType: string
  size: number
  /** File hasil yang terkunci sampai Pembayaran Akhir diterima. */
  locked?: boolean
  /** Isi file sudah dihapus otomatis karena masa simpan berakhir. */
  deleted?: boolean
  /** Kapan isi file dihapus otomatis; null untuk file hasil yang masih terkunci. */
  expiresAt?: string | null
}

export type OrderDocument = DocumentFile & {
  source: DocumentSource
  createdAt: string
}

export type DocumentItem = DocumentFile & {
  source: DocumentSource
  uploader: { id: string; name: string; role: UserRole }
  order: { id: string; code: string; serviceName: string }
  createdAt: string
}

export type DocumentsPage = {
  data: DocumentItem[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type DocumentSortField =
  'name' | 'uploader' | 'source' | 'size' | 'createdAt'

export type DocumentsQuery = {
  page: number
  limit: number
  source?: DocumentSource
  search?: string
  sortBy?: DocumentSortField
  order?: 'asc' | 'desc'
}

export function useDocuments(query: DocumentsQuery) {
  return useQuery({
    queryKey: ['documents', 'list', query],
    queryFn: async () =>
      (
        await api.get<DocumentsPage>('/documents', {
          params: { ...query, search: query.search || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

export function useDocumentsSummary(enabled = true) {
  return useQuery({
    queryKey: ['documents', 'summary'],
    enabled,
    queryFn: async () =>
      (
        await api.get<{ count: number; totalSize: number }>(
          '/documents/summary'
        )
      ).data,
  })
}

export function useOrderDocuments(orderId: string) {
  return useQuery({
    queryKey: ['documents', 'order', orderId],
    queryFn: async () =>
      (await api.get<OrderDocument[]>(`/orders/${orderId}/documents`)).data,
  })
}

/** Unggah file ke pesanan. */
export async function uploadDocument(
  orderId: string,
  file: File,
  source: DocumentSource
) {
  const form = new FormData()
  form.append('source', source)
  form.append('file', file)
  return (await api.post(`/orders/${orderId}/documents`, form)).data
}

/** Isi file sebagai blob, disimpan di cache agar thumbnail dan pratinjau tidak mengunduh dua kali. */
export function useDocumentBlob(id: string, enabled = true) {
  return useQuery({
    queryKey: ['document-blob', id],
    queryFn: () => fetchDocumentBlob(id),
    enabled,
    staleTime: Infinity,
    gcTime: 5 * 60_000,
    retry: false,
  })
}
