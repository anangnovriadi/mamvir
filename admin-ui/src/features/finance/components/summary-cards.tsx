import {
  ChartIncreaseIcon,
  MoneySend02Icon,
  ShoppingBag01Icon,
} from '@hugeicons/core-free-icons'
import { Skeleton } from '@/components/ui/skeleton'
import { StatCard } from '@/features/dashboard/components/stat-card'
import { formatRupiah } from '@/features/orders/data/labels'
import { type FinanceSummary } from '../data/finance-api'
import { signedRupiah } from '../data/labels'

/** Perubahan terhadap bulan lalu; tanpa pembanding jika bulan lalu masih nol. */
function compare(current: number, previous: number) {
  if (previous === 0) return undefined
  const percent = Math.round(((current - previous) / Math.abs(previous)) * 100)
  return {
    change: `${Math.abs(percent)}%`,
    trend: percent >= 0 ? ('up' as const) : ('down' as const),
  }
}

export function SummaryCards({ summary }: { summary?: FinanceSummary }) {
  if (!summary) {
    return (
      <div className='grid gap-4 sm:grid-cols-3'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[138px] rounded-sm' />
        ))}
      </div>
    )
  }

  const expenseChange = compare(summary.expense, summary.previous.expense)
  const profitChange = compare(summary.netProfit, summary.previous.netProfit)

  return (
    <div className='grid gap-4 sm:grid-cols-3'>
      <StatCard
        title='Omset Pesanan'
        value={formatRupiah(summary.revenue.amount)}
        icon={ShoppingBag01Icon}
        tone='blue'
        caption={
          summary.revenue.gatewayFee > 0
            ? `masuk bersih ${formatRupiah(summary.revenue.net)}`
            : `dari ${summary.revenue.count} tagihan lunas`
        }
      />
      <StatCard
        title='Pengeluaran'
        value={formatRupiah(summary.expense)}
        icon={MoneySend02Icon}
        tone='amber'
        {...expenseChange}
        // pengeluaran naik bukan kabar baik
        positive={expenseChange?.trend === 'down'}
        caption={
          summary.revenue.gatewayFee > 0
            ? `termasuk biaya gateway ${formatRupiah(summary.revenue.gatewayFee)}`
            : expenseChange
              ? 'dari bulan lalu'
              : 'server, domain, dan lainnya'
        }
      />
      <StatCard
        title='Laba Bersih'
        value={signedRupiah(summary.netProfit)}
        icon={ChartIncreaseIcon}
        tone='emerald'
        {...profitChange}
        caption={
          summary.margin === null
            ? 'belum ada pemasukan'
            : profitChange
              ? 'dari bulan lalu'
              : `margin ${summary.margin.toLocaleString('id-ID')}% dari pemasukan`
        }
      />
    </div>
  )
}
