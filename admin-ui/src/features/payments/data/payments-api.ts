import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { InvoiceStatus } from '@/features/invoices/data/invoices-api'

/** Alamat halaman bayar Midtrans untuk tagihan milik user. */
export function useCheckout() {
  return useMutation({
    mutationFn: async (invoiceId: string) =>
      (
        await api.post<{ paymentUrl: string }>(
          `/invoices/${invoiceId}/checkout`
        )
      ).data,
    onError: () => {},
  })
}

/** Cek ulang status pembayaran ke Midtrans setelah user kembali dari halaman bayar. */
export function useRefreshPaymentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (invoiceId: string) =>
      (
        await api.post<{ status: InvoiceStatus }>(
          `/invoices/${invoiceId}/payment-status`
        )
      ).data,
    onSuccess: ({ status }) => {
      if (status === 'unpaid' || status === 'void') return
      // documents: file hasil terbuka setelah Pembayaran Akhir
      for (const key of [
        'orders',
        'dashboard',
        'schedules',
        'notifications',
        'documents',
      ])
        void queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: () => {},
  })
}

/**
 * Selama halaman pesanan terbuka dan tagihan masih menunggu dibayar, tanyakan status ke
 * Midtrans berkala. Begitu pembayaran masuk, data pesanan dan file ikut diperbarui tanpa
 * perlu memuat ulang halaman, juga bila notifikasi Midtrans terlambat atau tidak sampai.
 */
export function usePaymentWatcher(
  invoiceId: string | undefined,
  status: InvoiceStatus | undefined,
  enabled: boolean
) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ['payment-watch', invoiceId, status],
    queryFn: async () => {
      const { data } = await api.post<{ status: InvoiceStatus }>(
        `/invoices/${invoiceId}/payment-status`
      )
      if (data.status !== status) {
        for (const key of [
          'orders',
          'invoices',
          'documents',
          'dashboard',
          'notifications',
        ])
          void queryClient.invalidateQueries({ queryKey: [key] })
      }
      return data
    },
    enabled: enabled && !!invoiceId,
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
    retry: false,
  })
}
