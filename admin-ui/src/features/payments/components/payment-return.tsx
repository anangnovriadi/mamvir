import { useEffect, useRef } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { toast } from 'sonner'
import type { PaymentStage } from '@/features/invoices/data/invoices-api'
import { useOrder } from '@/features/orders/data/orders-api'
import { useRefreshPaymentStatus } from '../data/payments-api'

const route = getRouteApi('/_authenticated/my-services/$orderId')

const SUCCESS: Record<PaymentStage, string> = {
  full: 'Pembayaran berhasil. Tagihan sudah lunas.',
  initial: 'Pembayaran Awal berhasil. Pesanan mulai dikerjakan.',
  final: 'Pembayaran Akhir berhasil. File hasil sudah bisa dibuka.',
}

/**
 * Kembali dari halaman Midtrans (URL berisi order_id): status dicek ulang ke server,
 * karena transaction_status di URL bisa diubah sendiri dan tidak boleh dipercaya.
 */
export function PaymentReturn({ orderId }: { orderId: string }) {
  const { order_id: paymentOrderId } = route.useSearch()
  const navigate = route.useNavigate()
  const { data: order } = useOrder(orderId)
  const { mutateAsync: refresh } = useRefreshPaymentStatus()
  const handled = useRef(false)
  const invoice = order?.invoice

  useEffect(() => {
    if (!paymentOrderId || !invoice || handled.current) return
    handled.current = true
    void navigate({ search: {}, replace: true })
    // tahap yang sedang dibayar; null bila notifikasi Midtrans sudah lebih dulu memprosesnya
    const stage = invoice.payment.nextStage
    if (!stage) {
      toast.success(SUCCESS[invoice.status === 'partial' ? 'initial' : 'full'])
      return
    }
    const id = toast.loading('Memeriksa pembayaran...')
    refresh(invoice.id)
      .then(({ status }) => {
        const done =
          stage === 'initial'
            ? status === 'partial' || status === 'paid'
            : status === 'paid'
        if (done) toast.success(SUCCESS[stage], { id })
        else
          toast.info('Pembayaran belum kami terima.', {
            id,
            description:
              'Jika Anda sudah membayar, status tagihan diperbarui otomatis dalam beberapa saat.',
          })
      })
      .catch(() =>
        toast.error('Status pembayaran belum bisa dicek. Coba muat ulang.', {
          id,
        })
      )
  }, [paymentOrderId, invoice, navigate, refresh])

  return null
}
