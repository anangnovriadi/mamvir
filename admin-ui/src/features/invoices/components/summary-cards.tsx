import {
  CheckmarkCircle02Icon,
  Clock01Icon,
  Invoice01Icon,
} from '@hugeicons/core-free-icons'
import { Skeleton } from '@/components/ui/skeleton'
import { StatCard } from '@/features/dashboard/components/stat-card'
import { formatRupiah } from '@/features/orders/data/labels'
import { useInvoicesSummary } from '../data/invoices-api'

/** Ringkasan tagihan, gaya sama dengan kartu di Dashboard. */
export function SummaryCards() {
  const { data } = useInvoicesSummary()

  if (!data) {
    return (
      <div className='grid gap-4 sm:grid-cols-3'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-32' />
        ))}
      </div>
    )
  }

  const { unpaid, partial, paid } = data
  // tagihan dua tahap yang baru dibayar 50%: sisanya belum, Pembayaran Awal sudah masuk
  const outstanding = unpaid.amount + partial.amount
  const received = paid.amount + partial.received
  const totalCount = unpaid.count + partial.count + paid.count
  const totalAmount = outstanding + received
  const paidPercent = totalAmount
    ? Math.round((received / totalAmount) * 100)
    : 0

  return (
    <div className='grid gap-4 sm:grid-cols-3'>
      <StatCard
        title='Belum Dibayar'
        value={formatRupiah(outstanding)}
        icon={Clock01Icon}
        tone='amber'
        caption={
          partial.count
            ? `${unpaid.count} belum bayar, ${partial.count} menunggu Pembayaran Akhir`
            : `${unpaid.count} tagihan menunggu pembayaran`
        }
      />
      <StatCard
        title='Sudah Diterima'
        value={formatRupiah(received)}
        icon={CheckmarkCircle02Icon}
        tone='emerald'
        caption={
          partial.count
            ? `${paid.count} lunas, ${partial.count} Pembayaran Awal`
            : `${paid.count} tagihan lunas`
        }
      />
      <StatCard
        title='Total Tagihan'
        value={formatRupiah(totalAmount)}
        icon={Invoice01Icon}
        tone='blue'
        caption={`${totalCount} tagihan, ${paidPercent}% sudah dibayar`}
      />
    </div>
  )
}
