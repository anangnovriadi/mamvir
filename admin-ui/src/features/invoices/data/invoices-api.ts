import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type OrderStatus } from '@/features/orders/data/orders-api'

export type InvoiceStatus = 'unpaid' | 'paid' | 'void'

export type Invoice = {
  id: string
  code: string
  amount: number
  status: InvoiceStatus
  paidAt: string | null
  /** null: dikonfirmasi manual oleh admin. */
  paymentMethod: string | null
  gatewayFee: number
  netAmount: number
  order: { id: string; code: string; status: OrderStatus; serviceName: string }
  customer: { id: string; name: string; email: string }
  createdAt: string
}

export type InvoicesPage = {
  data: Invoice[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type InvoicesSummary = {
  unpaid: { count: number; amount: number }
  paid: { count: number; amount: number }
}

export type InvoicesQuery = {
  page: number
  limit: number
  status?: InvoiceStatus
  search?: string
}

export function useInvoices(query: InvoicesQuery) {
  return useQuery({
    queryKey: ['invoices', 'list', query],
    queryFn: async () =>
      (
        await api.get<InvoicesPage>('/invoices', {
          params: { ...query, search: query.search || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

export function useInvoicesSummary() {
  return useQuery({
    queryKey: ['invoices', 'summary'],
    queryFn: async () =>
      (await api.get<InvoicesSummary>('/invoices/summary')).data,
  })
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...changes
    }: {
      id: string
      status?: 'paid' | 'unpaid'
      amount?: number
    }) => (await api.patch<Invoice>(`/invoices/${id}`, changes)).data,
    onSuccess: () => {
      // detail pesanan juga menampilkan status pembayaran
      void queryClient.invalidateQueries({ queryKey: ['invoices'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: () => {},
  })
}
