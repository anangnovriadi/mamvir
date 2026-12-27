import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRupiah } from '@/features/orders/data/labels'
import { type FinanceSummary } from '../data/finance-api'
import { monthDate, shortRupiah, signedRupiah } from '../data/labels'

const SERIES = [
  { key: 'income', label: 'Pemasukan', swatch: 'bg-chart-1' },
  { key: 'expense', label: 'Pengeluaran', swatch: 'bg-chart-4' },
  { key: 'netProfit', label: 'Laba bersih', swatch: 'bg-emerald-500' },
] as const

/** Pemasukan dan pengeluaran per bulan, dengan garis laba bersih. */
export function CashflowChart({ summary }: { summary?: FinanceSummary }) {
  const rows =
    summary?.trend.map((row) => ({
      ...row,
      label: format(monthDate(row.month), 'MMM', { locale: localeId }),
      full: format(monthDate(row.month), 'MMMM yyyy', { locale: localeId }),
    })) ?? []

  return (
    <Card className='gap-0 p-0 lg:col-span-2'>
      <div className='flex flex-wrap items-start justify-between gap-3 px-6 pt-5'>
        <div>
          <h2 className='font-semibold'>Arus Kas</h2>
          <p className='text-sm text-muted-foreground'>
            Enam bulan terakhir sampai bulan terpilih.
          </p>
        </div>
        <div className='flex flex-wrap gap-4 text-xs text-muted-foreground'>
          {SERIES.map((series) => (
            <span key={series.key} className='flex items-center gap-1.5'>
              <span className={`size-2.5 rounded-[3px] ${series.swatch}`} />
              {series.label}
            </span>
          ))}
        </div>
      </div>
      <div className='px-4 pt-4 pb-5'>
        {!summary ? (
          <Skeleton className='h-[280px] w-full' />
        ) : (
          <ResponsiveContainer width='100%' height={280}>
            <ComposedChart
              data={rows}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid vertical={false} stroke='var(--border)' />
              <XAxis
                dataKey='label'
                stroke='var(--muted-foreground)'
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                direction='ltr'
                stroke='var(--muted-foreground)'
                fontSize={12}
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={shortRupiah}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as
                    (typeof rows)[number] | undefined
                  if (!active || !row) return null
                  return (
                    <div className='grid min-w-44 gap-1 rounded-sm border bg-popover px-3 py-2 text-sm shadow-xs'>
                      <p className='text-muted-foreground'>{row.full}</p>
                      {SERIES.map((series) => (
                        <p
                          key={series.key}
                          className='flex items-center justify-between gap-4'
                        >
                          <span className='flex items-center gap-1.5 text-muted-foreground'>
                            <span
                              className={`size-2 rounded-[2px] ${series.swatch}`}
                            />
                            {series.label}
                          </span>
                          <span className='font-medium tabular-nums'>
                            {series.key === 'netProfit'
                              ? signedRupiah(row.netProfit)
                              : formatRupiah(row[series.key])}
                          </span>
                        </p>
                      ))}
                    </div>
                  )
                }}
              />
              <Bar
                dataKey='income'
                className='fill-chart-1'
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey='expense'
                className='fill-chart-4'
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Line
                dataKey='netProfit'
                type='linear'
                stroke='var(--color-emerald-500)'
                strokeWidth={2}
                dot={{ r: 3, fill: 'var(--color-emerald-500)', strokeWidth: 0 }}
                activeDot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  )
}
