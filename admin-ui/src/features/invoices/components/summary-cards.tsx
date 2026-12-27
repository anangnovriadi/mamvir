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

  const { unpaid, paid } = data
  const totalCount = unpaid.count + paid.count
  const totalAmount = unpaid.amount + paid.amount
  const paidPercent = totalAmount
    ? Math.round((paid.amount / totalAmount) * 100)
    : 0

  return (
    <div className='grid gap-4 sm:grid-cols-3'>
      <StatCard
        title='Belum Dibayar'
        value={formatRupiah(unpaid.amount)}
        icon={Clock01Icon}
        tone='amber'
        caption={`${unpaid.count} tagihan menunggu pembayaran`}
      />
      <StatCard
        title='Sudah Lunas'
        value={formatRupiah(paid.amount)}
        icon={CheckmarkCircle02Icon}
        tone='emerald'
        caption={`${paid.count} tagihan lunas`}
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
