import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRupiah } from '@/features/orders/data/labels'
import { type FinanceSummary } from '../data/finance-api'
import { CATEGORY_META } from '../data/labels'

type Props = { summary?: FinanceSummary; onAdd: () => void }

/** Ke mana uang keluar bulan ini, dari kategori terbesar. */
export function ExpenseBreakdown({ summary, onAdd }: Props) {
  const rows = summary?.expenseByCategory ?? []
  const total = summary?.expense ?? 0

  return (
    <Card className='gap-0 p-0'>
      <div className='px-6 pt-5'>
        <h2 className='font-semibold'>Rincian Pengeluaran</h2>
        <p className='text-sm text-muted-foreground'>
          Per kategori untuk bulan ini.
        </p>
      </div>
      <div className='flex-1 px-6 pt-4 pb-5'>
        {!summary ? (
          <div className='space-y-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className='h-9 w-full' />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className='flex h-full min-h-56 flex-col items-center justify-center gap-2 text-center'>
            <p className='font-medium'>Belum ada pengeluaran</p>
            <p className='max-w-60 text-sm text-muted-foreground'>
              Catat biaya server, domain, atau kebutuhan lain agar laba bersih
              akurat.
            </p>
            <Button
              size='sm'
              variant='outline'
              className='mt-1'
              onClick={onAdd}
            >
              Catat Pengeluaran
            </Button>
          </div>
        ) : (
          <ul className='space-y-4'>
            {rows.map((row) => {
              const meta = CATEGORY_META[row.category]
              const percent = total > 0 ? (row.amount / total) * 100 : 0
              return (
                <li key={row.category} className='grid gap-2'>
                  <div className='flex items-center gap-3'>
                    <span className='flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                      <HugeiconsIcon icon={meta.icon} className='size-4' />
                    </span>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-sm font-medium'>
                        {meta.label}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        {row.automatic
                          ? `Otomatis dari ${row.count} pembayaran`
                          : `${row.count} transaksi`}
                      </p>
                    </div>
                    <div className='text-end'>
                      <p className='text-sm font-medium tabular-nums'>
                        {formatRupiah(row.amount)}
                      </p>
                      <p className='text-xs text-muted-foreground tabular-nums'>
                        {Math.round(percent)}%
                      </p>
                    </div>
                  </div>
                  <div className='h-1.5 overflow-hidden rounded-full bg-muted'>
                    <div
                      className='h-full rounded-full bg-chart-1'
                      style={{ width: `${Math.max(percent, 2)}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Card>
  )
}
