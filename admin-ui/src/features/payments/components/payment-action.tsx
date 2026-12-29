import type {
  InvoicePayment,
  InvoiceStatus,
} from '@/features/invoices/data/invoices-api'
import { formatRupiah } from '@/features/orders/data/labels'
import { PayButton } from './pay-button'

type Props = {
  invoice: { id: string; status: InvoiceStatus; payment: InvoicePayment }
  /** Waktu hasil pengerjaan dikirim; Pembayaran Akhir baru bisa setelahnya. */
  deliveredAt: string | null
}

/** Tombol bayar di detail pesanan untuk tahap yang sedang berjalan. */
export function PaymentAction({ invoice, deliveredAt }: Props) {
  const { nextStage, amountDue } = invoice.payment
  if (!nextStage) return null

  if (nextStage === 'final' && !deliveredAt) {
    return (
      <p className='mt-3 rounded-sm border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground'>
        Pembayaran Akhir dibuka setelah hasil pengerjaan dikirim.
      </p>
    )
  }

  const label = {
    full: 'Bayar Sekarang',
    initial: `Bayar Pembayaran Awal ${formatRupiah(amountDue)}`,
    final: `Bayar Pembayaran Akhir ${formatRupiah(amountDue)}`,
  }[nextStage]
  return (
    <div className='mt-3'>
      <PayButton invoiceId={invoice.id} className='w-full'>
        {label}
      </PayButton>
      {nextStage === 'final' && (
        <p className='mt-1.5 text-center text-xs text-muted-foreground'>
          Setelah dibayar, file hasil langsung bisa dibuka.
        </p>
      )}
    </div>
  )
}
