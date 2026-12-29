import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import { saveBlob } from '@/lib/files'
import { type OrderStatus } from '@/features/orders/data/orders-api'

export type InvoiceStatus = 'unpaid' | 'partial' | 'paid' | 'void'

/** Tahap pembayaran: tunggal (Tutoring), atau Pembayaran Awal lalu Pembayaran Akhir. */
export type PaymentStage = 'full' | 'initial' | 'final'

/** Rincian dua tahap; nominal awal adalah yang sudah dibayar atau yang akan dibayar. */
export type InvoicePayment = {
  installment: boolean
  initialAmount: number
  finalAmount: number
  initialPaidAt: string | null
  /** Tahap yang dibayar berikutnya; null bila lunas atau dibatalkan. */
  nextStage: PaymentStage | null
  amountDue: number
}

export type Invoice = {
  id: string
  code: string
  amount: number
  status: InvoiceStatus
  paidAt: string | null
  payment: InvoicePayment
  /** Kode metode bayar (mis. bca_va) dan namanya; null selama belum lunas. */
  paymentMethod: string | null
  paymentMethodLabel: string | null
  gatewayFee: number
  netAmount: number
  order: {
    id: string
    code: string
    status: OrderStatus
    serviceName: string
    deliveredAt: string | null
  }
  customer: { id: string; name: string; email: string }
  createdAt: string
}

export type InvoicesPage = {
  data: Invoice[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type InvoicesSummary = {
  unpaid: { count: number; amount: number }
  /** Pembayaran Awal diterima; nominalnya sisa Pembayaran Akhir. */
  partial: { count: number; amount: number; received: number }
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
    mutationFn: async ({ id, amount }: { id: string; amount: number }) =>
      (await api.patch<Invoice>(`/invoices/${id}`, { amount })).data,
    onSuccess: () => {
      // detail pesanan dan dashboard juga menampilkan nominal tagihan
      for (const key of ['invoices', 'orders', 'dashboard'])
        void queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: () => {},
  })
}

export type MyInvoicesQuery = {
  page: number
  limit: number
  status?: InvoiceStatus
}

/** Tagihan Saya: tagihan dari pesanan milik user. */
export function useMyInvoices(query: MyInvoicesQuery) {
  return useQuery({
    queryKey: ['invoices', 'mine', query],
    queryFn: async () =>
      (await api.get<InvoicesPage>('/invoices/mine', { params: query })).data,
    placeholderData: keepPreviousData,
  })
}

export type MyInvoiceCounts = {
  all: number
  unpaid: number
  partial: number
  paid: number
}

/** Jumlah tagihan user per status, untuk angka di tab. */
export function useMyInvoiceCounts() {
  return useQuery({
    queryKey: ['invoices', 'mine', 'counts'],
    queryFn: async () =>
      (await api.get<MyInvoiceCounts>('/invoices/mine/counts')).data,
  })
}

/** Unduh kwitansi PDF (setelah pembayaran diterima). */
export async function downloadReceipt(invoice: { id: string; code: string }) {
  const { data } = await api.get<Blob>(`/invoices/${invoice.id}/receipt`, {
    responseType: 'blob',
  })
  saveBlob(data, `Kwitansi ${invoice.code}.pdf`)
}
