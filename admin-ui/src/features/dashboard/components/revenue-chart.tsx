import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatRupiah } from '@/features/orders/data/labels'

/** Singkat untuk sumbu: 1,5 jt, 750 rb. */
function shortRupiah(value: number) {
  if (value >= 1_000_000)
    return `${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  if (value >= 1_000) return `${Math.round(value / 1_000)} rb`
  return String(value)
}

type Props = { data: { month: string; amount: number }[] }

export function RevenueChart({ data }: Props) {
  const rows = data.map((row) => ({
    ...row,
    label: format(new Date(`${row.month}-01T00:00:00`), 'MMM', {
      locale: localeId,
    }),
    full: format(new Date(`${row.month}-01T00:00:00`), 'MMMM yyyy', {
      locale: localeId,
    }),
  }))

  return (
    <ResponsiveContainer width='100%' height={300}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
              <div className='rounded-sm border bg-popover px-3 py-2 text-sm shadow-xs'>
                <p className='text-muted-foreground'>{row.full}</p>
                <p className='font-medium tabular-nums'>
                  {formatRupiah(row.amount)}
                </p>
              </div>
            )
          }}
        />
        <Bar
          dataKey='amount'
          fill='currentColor'
          radius={[4, 4, 0, 0]}
          className='fill-chart-1'
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
