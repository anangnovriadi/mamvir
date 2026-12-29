import { useState } from 'react'
import { format, isSameDay } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Add01Icon,
  Calendar03Icon,
  CalendarAdd01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { CreateOrderDialog } from '@/features/orders/components/create-order-dialog'
import { formatRupiah } from '@/features/orders/data/labels'
import { PayButton } from '@/features/payments/components/pay-button'
import { CopyLinkButton } from '@/features/schedules/components/copy-link-button'
import { GoogleMeetLogo } from '@/features/schedules/components/google-meet'
import {
  STATUS_LABELS,
  canReschedule,
  chipStyle,
  dayLabel,
  isPast,
  isUrl,
  timeRange,
} from '@/features/schedules/data/format'
import {
  type Schedule,
  type UnscheduledOrder,
  useMySchedules,
  useUnscheduledOrders,
} from '@/features/schedules/data/schedules-api'
import { BookSessionDialog } from './book-session-dialog'
import { RescheduleDialog } from './reschedule-dialog'

type Tab = 'upcoming' | 'history'

const isClosed = (schedule: Schedule) =>
  schedule.status !== 'scheduled' || isPast(schedule)

/** Link Google Calendar untuk menyimpan sesi (waktu dalam UTC). */
function googleCalendarUrl(schedule: Schedule) {
  const stamp = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${schedule.title} (Mamvir)`,
    dates: `${stamp(schedule.startsAt)}/${stamp(schedule.endsAt)}`,
    details: `Sesi ${schedule.order.serviceName} bersama mentor Mamvir (${schedule.order.code}).`,
    location: schedule.location ?? 'Google Meet',
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

/** Kelompokkan sesi per hari, urutan mengikuti daftar. */
function groupByDay(items: Schedule[]) {
  const groups: { day: Date; items: Schedule[] }[] = []
  for (const item of items) {
    const day = new Date(item.startsAt)
    const last = groups[groups.length - 1]
    if (last && isSameDay(last.day, day)) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}

/** Jadwal Saya (role user): sesi Tutoring & Asistensi dari semua pesanan. */
export function MySchedules() {
  const { data = [], isLoading, isError, refetch } = useMySchedules()
  const { data: waiting = [] } = useUnscheduledOrders()
  const [tab, setTab] = useState<Tab>('upcoming')
  const [ordering, setOrdering] = useState(false)

  const upcoming = data.filter((schedule) => !isClosed(schedule))
  // riwayat: terbaru dulu
  const history = data.filter(isClosed).reverse()
  const items = tab === 'upcoming' ? upcoming : history

  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: 'upcoming', label: 'Akan Datang', count: upcoming.length },
    { value: 'history', label: 'Riwayat', count: history.length },
  ]

  return (
    <>
      <Header />
      <PageHeader
        title='Jadwal Saya'
        actions={
          <Button size='sm' onClick={() => setOrdering(true)}>
            <HugeiconsIcon icon={Add01Icon} className='size-4' />
            Jadwalkan Sesi
          </Button>
        }
      />
      <Main>
        <div className='overflow-hidden rounded-sm border bg-card'>
          <div className='flex flex-wrap gap-1 border-b px-4 py-3'>
            {tabs.map((item) => (
              <Button
                key={item.value}
                variant='ghost'
                size='sm'
                aria-pressed={tab === item.value}
                onClick={() => setTab(item.value)}
                className={cn(
                  'gap-2 font-normal text-muted-foreground',
                  tab === item.value &&
                    'bg-muted font-medium text-foreground hover:bg-muted'
                )}
              >
                {item.label}
                <span className='rounded-sm bg-background px-1.5 text-xs text-muted-foreground tabular-nums'>
                  {item.count}
                </span>
              </Button>
            ))}
          </div>

          {tab === 'upcoming' && waiting.length > 0 && (
            <WaitingOrders orders={waiting} />
          )}
          {isLoading ? (
            <div className='space-y-3 p-4'>
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className='h-28 rounded-sm' />
              ))}
            </div>
          ) : items.length === 0 && !(tab === 'upcoming' && waiting.length) ? (
            <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
              <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={Calendar03Icon} className='size-5' />
              </div>
              <p className='font-medium'>
                {isError
                  ? 'Gagal memuat jadwal'
                  : tab === 'upcoming'
                    ? 'Belum ada sesi terjadwal'
                    : 'Belum ada riwayat sesi'}
              </p>
              <p className='max-w-sm text-sm text-muted-foreground'>
                {isError
                  ? 'Periksa koneksi ke server, lalu coba lagi.'
                  : tab === 'upcoming'
                    ? 'Pesan layanan Tutoring & Asistensi. Setelah lunas, Anda bisa memilih jadwal sesi sendiri.'
                    : 'Sesi yang sudah lewat atau selesai akan muncul di sini.'}
              </p>
              {isError ? (
                <Button
                  variant='outline'
                  size='sm'
                  className='mt-1'
                  onClick={() => refetch()}
                >
                  Coba Lagi
                </Button>
              ) : (
                tab === 'upcoming' && (
                  <Button
                    size='sm'
                    className='mt-1'
                    onClick={() => setOrdering(true)}
                  >
                    Pesan Tutoring & Asistensi
                  </Button>
                )
              )}
            </div>
          ) : (
            groupByDay(items).map((group) => (
              <section key={group.day.toISOString()}>
                <h2 className='border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground capitalize'>
                  {dayLabel(group.day)}
                  {/* hari relatif tetap disertai tanggal */}
                  {['Hari ini', 'Besok', 'Kemarin'].includes(
                    dayLabel(group.day)
                  ) &&
                    `, ${format(group.day, 'EEEE d MMMM yyyy', { locale: localeId })}`}
                </h2>
                <ul className='divide-y border-b last:border-b-0'>
                  {group.items.map((schedule) => (
                    <SessionRow key={schedule.id} schedule={schedule} />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </Main>
      {/* pesan sesi baru: hanya kategori Tutoring & Asistensi */}
      {ordering && (
        <CreateOrderDialog
          open
          defaultCategory='tutoring'
          lockCategory
          onOpenChange={(open) => !open && setOrdering(false)}
        />
      )}
    </>
  )
}

function SessionRow({ schedule }: { schedule: Schedule }) {
  const [rescheduling, setRescheduling] = useState(false)
  const closed = isClosed(schedule)
  const link = isUrl(schedule.location) ? schedule.location! : null

  return (
    <li className='flex flex-col gap-3 px-4 py-4 sm:flex-row sm:gap-4'>
      <div className='w-28 shrink-0 tabular-nums'>
        <p className={cn('font-semibold', closed && 'text-muted-foreground')}>
          {timeRange(schedule)}
        </p>
        <p className='text-xs text-muted-foreground'>
          {schedule.durationMinutes} menit
        </p>
      </div>

      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <p
                className={cn(
                  'font-medium',
                  closed && 'text-muted-foreground',
                  schedule.status === 'cancelled' && 'line-through'
                )}
              >
                {schedule.title}
              </p>
              <span
                className={cn(
                  'rounded-sm border px-1.5 py-0.5 text-[11px] font-medium',
                  chipStyle(schedule)
                )}
              >
                {isPast(schedule)
                  ? 'Sudah lewat'
                  : STATUS_LABELS[schedule.status]}
              </span>
            </div>
            <div className='mt-1 flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
              <Link
                to='/my-services/$orderId'
                params={{ orderId: schedule.order.id }}
                className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide transition-colors hover:text-foreground'
              >
                {schedule.order.code}
              </Link>
              <span className='truncate'>{schedule.order.serviceName}</span>
            </div>
          </div>

          {!closed && (
            <div className='flex shrink-0 items-center gap-2'>
              {canReschedule(schedule) && (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setRescheduling(true)}
                >
                  Ganti Jadwal
                </Button>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='outline'
                    size='icon'
                    className='size-8 text-muted-foreground hover:text-foreground'
                    asChild
                  >
                    <a
                      href={googleCalendarUrl(schedule)}
                      target='_blank'
                      rel='noreferrer'
                    >
                      <HugeiconsIcon
                        icon={CalendarAdd01Icon}
                        className='size-4'
                      />
                      <span className='sr-only'>Simpan ke Google Calendar</span>
                    </a>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Simpan ke Google Calendar</TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>

        {schedule.notes && (
          <p className='mt-2 text-xs whitespace-pre-wrap text-muted-foreground'>
            {schedule.notes}
          </p>
        )}
        <RescheduleInfo schedule={schedule} />

        {/* link Google Meet */}
        {link ? (
          <div className='mt-3 flex items-center gap-2.5 rounded-sm border bg-muted/40 px-3 py-2'>
            <GoogleMeetLogo className='size-4 shrink-0' />
            <p className='min-w-0 flex-1 truncate text-sm'>
              {link.replace(/^https?:\/\//, '')}
            </p>
            <CopyLinkButton link={link} />
            {!closed && (
              <Button size='sm' className='h-7 px-3 text-xs' asChild>
                <a href={link} target='_blank' rel='noreferrer'>
                  Gabung
                </a>
              </Button>
            )}
          </div>
        ) : (
          !closed && (
            <div className='mt-3 flex items-center gap-2.5 rounded-sm border border-dashed px-3 py-2.5'>
              <GoogleMeetLogo className='size-4 shrink-0 opacity-60' />
              <p className='text-sm text-muted-foreground'>
                Link Google Meet muncul di sini setelah disiapkan mentor.
              </p>
            </div>
          )
        )}

        {rescheduling && (
          <RescheduleDialog
            schedule={schedule}
            onClose={() => setRescheduling(false)}
          />
        )}
      </div>
    </li>
  )
}

/** Status permintaan ganti jadwal terakhir: menunggu, atau ditolak beserta alasannya. */
function RescheduleInfo({ schedule }: { schedule: Schedule }) {
  const request = schedule.reschedule
  if (!request || request.status === 'approved' || isClosed(schedule))
    return null
  const proposed = format(
    new Date(request.proposedStartsAt),
    'EEEE d MMM yyyy, HH.mm',
    { locale: localeId }
  )
  return request.status === 'pending' ? (
    <p className='mt-2 inline-flex rounded-sm border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'>
      Menunggu persetujuan mentor untuk pindah ke {proposed}
    </p>
  ) : (
    <p className='mt-2 text-xs text-destructive'>
      Permintaan pindah ke {proposed} ditolak: {request.responseNote}
    </p>
  )
}

/** Pesanan Tutoring yang belum punya sesi: bayar dulu, lalu pilih jadwal sendiri. */
function WaitingOrders({ orders }: { orders: UnscheduledOrder[] }) {
  const [booking, setBooking] = useState<UnscheduledOrder | null>(null)
  return (
    <section className='border-b'>
      <h2 className='border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground'>
        Menunggu dijadwalkan
      </h2>
      <ul className='divide-y'>
        {orders.map((order) => {
          const unpaid = order.invoice?.status === 'unpaid'
          return (
            <li
              key={order.orderId}
              className='flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3'
            >
              <div className='min-w-0 flex-1'>
                <p className='font-medium'>{order.serviceName}</p>
                <div className='mt-0.5 flex items-center gap-2 text-xs text-muted-foreground'>
                  <Link
                    to='/my-services/$orderId'
                    params={{ orderId: order.orderId }}
                    className='rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide transition-colors hover:text-foreground'
                  >
                    {order.code}
                  </Link>
                  <span>
                    {unpaid
                      ? 'Bayar tagihan dulu, lalu pilih jadwal sesi'
                      : 'Sudah lunas. Pilih tanggal dan jam sesi Anda'}
                  </span>
                </div>
              </div>
              {unpaid && order.invoice ? (
                <div className='flex items-center gap-3'>
                  <div className='text-end leading-tight'>
                    <p className='text-xs text-amber-700 dark:text-amber-400'>
                      Belum dibayar
                    </p>
                    <p className='font-semibold tabular-nums'>
                      {formatRupiah(order.invoice.amount)}
                    </p>
                  </div>
                  <PayButton size='sm' invoiceId={order.invoice.id}>
                    Bayar
                  </PayButton>
                </div>
              ) : (
                <Button size='sm' onClick={() => setBooking(order)}>
                  <HugeiconsIcon icon={Calendar03Icon} className='size-4' />
                  Pilih Jadwal
                </Button>
              )}
            </li>
          )
        })}
      </ul>
      {booking && (
        <BookSessionDialog order={booking} onClose={() => setBooking(null)} />
      )}
    </section>
  )
}
