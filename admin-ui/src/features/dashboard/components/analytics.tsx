import {
  ChartDecreaseIcon,
  Clock01Icon,
  CursorPointer01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AnalyticsChart } from './analytics-chart'
import { StatCard } from './stat-card'

export function Analytics() {
  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Trafik</CardTitle>
          <CardDescription>Klik dan pengunjung unik mingguan</CardDescription>
        </CardHeader>
        <CardContent className='px-6'>
          <AnalyticsChart />
        </CardContent>
      </Card>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total Klik'
          value='1,248'
          icon={CursorPointer01Icon}
          tone='blue'
          change='12.4%'
          caption='dibanding minggu lalu'
        />
        <StatCard
          title='Pengunjung Unik'
          value='832'
          icon={UserIcon}
          tone='violet'
          change='5.8%'
          caption='dibanding minggu lalu'
        />
        <StatCard
          title='Rasio Pentalan'
          value='42%'
          icon={ChartDecreaseIcon}
          tone='amber'
          change='3.2%'
          caption='dibanding minggu lalu'
          trend='down'
          positive
        />
        <StatCard
          title='Rata-rata Sesi'
          value='3m 24d'
          icon={Clock01Icon}
          tone='emerald'
          change='18d'
          caption='dibanding minggu lalu'
        />
      </div>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
        <Card className='col-span-1 lg:col-span-4'>
          <CardHeader>
            <CardTitle>Sumber Rujukan</CardTitle>
            <CardDescription>Sumber utama penyumbang trafik</CardDescription>
          </CardHeader>
          <CardContent>
            <SimpleBarList
              items={[
                { name: 'Langsung', value: 512 },
                { name: 'Product Hunt', value: 238 },
                { name: 'Twitter', value: 174 },
                { name: 'Blog', value: 104 },
              ]}
              barClass='bg-chart-1'
              valueFormatter={(n) => `${n}`}
            />
          </CardContent>
        </Card>
        <Card className='col-span-1 lg:col-span-3'>
          <CardHeader>
            <CardTitle>Perangkat</CardTitle>
            <CardDescription>
              Cara pengguna mengakses aplikasi Anda
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SimpleBarList
              items={[
                { name: 'Desktop', value: 74 },
                { name: 'Seluler', value: 22 },
                { name: 'Tablet', value: 4 },
              ]}
              barClass='bg-chart-2'
              valueFormatter={(n) => `${n}%`}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function SimpleBarList({
  items,
  valueFormatter,
  barClass,
}: {
  items: { name: string; value: number }[]
  valueFormatter: (n: number) => string
  barClass: string
}) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ul className='space-y-3'>
      {items.map((i) => {
        const width = `${Math.round((i.value / max) * 100)}%`
        return (
          <li key={i.name} className='flex items-center justify-between gap-3'>
            <div className='min-w-0 flex-1'>
              <div className='mb-1 truncate text-xs text-muted-foreground'>
                {i.name}
              </div>
              <div className='h-2.5 w-full rounded-full bg-muted'>
                <div
                  className={`h-2.5 rounded-full ${barClass}`}
                  style={{ width }}
                />
              </div>
            </div>
            <div className='ps-2 text-xs font-medium tabular-nums'>
              {valueFormatter(i.value)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
