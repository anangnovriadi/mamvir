import { useState } from 'react'
import { format, isSameDay } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Add01Icon,
  Calendar03Icon,
  CalendarAdd01Icon,
  Clock01Icon,
  Copy01Icon,
  MoreHorizontalIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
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
    details: `Sesi ${schedule.order.serviceName} bersama Mamvir (${schedule.order.code}).`,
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
          <div className='m-3 grid grid-cols-2 gap-1 rounded-md bg-muted p-1 sm:m-0 sm:flex sm:flex-wrap sm:rounded-none sm:border-b sm:bg-transparent sm:px-4 sm:py-3'>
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
                    'bg-background font-medium text-foreground shadow-xs hover:bg-background sm:bg-muted sm:shadow-none sm:hover:bg-muted'
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-medium tabular-nums',
                    tab === item.value
                      ? 'bg-muted text-foreground sm:bg-background sm:shadow-xs'
                      : 'bg-background/70 text-muted-foreground sm:bg-muted'
                  )}
                >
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
                <ul className='border-b py-1 last:border-b-0'>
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

  async function copyLink() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Link Meet disalin.')
    } catch {
      toast.error('Gagal menyalin link.')
    }
  }

  return (
    <li className='flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-5'>
      {/* jam sesi: zona waktu menempel di jam, durasi di bawahnya */}
      <div className='flex shrink-0 items-center gap-3 tabular-nums sm:w-36 sm:flex-col sm:items-start sm:gap-1'>
        <p
          className={cn(
            'flex items-baseline gap-1.5 font-semibold',
            closed && 'text-muted-foreground'
          )}
        >
          {timeRange(schedule)}
          <span className='text-[11px] font-medium text-muted-foreground'>
            WIB
          </span>
        </p>
        <p className='flex items-center gap-1 text-xs text-muted-foreground'>
          <HugeiconsIcon icon={Clock01Icon} className='size-3.5' />
          {schedule.durationMinutes} menit
        </p>
      </div>

      {/* judul, pesanan, dan keterangan */}
      <div className='min-w-0 flex-1'>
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
          {/* di tab Akan Datang status Terjadwal sudah jelas, jadi hanya yang lain yang diberi label */}
          {closed && (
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
          )}
        </div>
        <div className='mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground'>
          <Link
            to='/my-services/$orderId'
            params={{ orderId: schedule.order.id }}
            className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors hover:text-foreground'
          >
            {schedule.order.code}
          </Link>
          <span className='truncate'>{schedule.order.serviceName}</span>
          {/* link Meet hanya ditampilkan bila sudah tersedia */}
          {!closed && link && (
            <span className='flex min-w-0 items-center gap-1.5'>
              <span aria-hidden='true'>·</span>
              <GoogleMeetLogo className='size-3.5 shrink-0' />
              <span className='truncate'>
                {link.replace(/^https?:\/\//, '')}
              </span>
            </span>
          )}
        </div>
        {schedule.notes && (
          <p className='mt-2 text-xs whitespace-pre-wrap text-muted-foreground'>
            {schedule.notes}
          </p>
        )}
        <RescheduleInfo schedule={schedule} />
      </div>

      {/* aksi */}
      {!closed && (
        <div className='flex shrink-0 items-center gap-2'>
          {link ? (
            <Button size='sm' asChild>
              <a href={link} target='_blank' rel='noreferrer'>
                <GoogleMeetLogo className='size-4' />
                Gabung Meet
              </a>
            </Button>
          ) : (
            <Button size='sm' variant='outline' disabled>
              <GoogleMeetLogo className='size-4 opacity-60' />
              Gabung Meet
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='icon' className='size-8'>
                <HugeiconsIcon icon={MoreHorizontalIcon} className='size-4' />
                <span className='sr-only'>Aksi lain</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-52'>
              {canReschedule(schedule) && (
                <DropdownMenuItem onClick={() => setRescheduling(true)}>
                  <HugeiconsIcon icon={Calendar03Icon} className='size-4' />
                  Ganti Jadwal
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <a
                  href={googleCalendarUrl(schedule)}
                  target='_blank'
                  rel='noreferrer'
                >
                  <HugeiconsIcon icon={CalendarAdd01Icon} className='size-4' />
                  Simpan ke Google Calendar
                </a>
              </DropdownMenuItem>
              {link && (
                <DropdownMenuItem onClick={copyLink}>
                  <HugeiconsIcon icon={Copy01Icon} className='size-4' />
                  Salin Link Meet
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {closed && link && (
        <div className='shrink-0'>
          <CopyLinkButton link={link} />
        </div>
      )}

      {rescheduling && (
        <RescheduleDialog
          schedule={schedule}
          onClose={() => setRescheduling(false)}
        />
      )}
    </li>
  )
}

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
      Menunggu persetujuan admin untuk pindah ke {proposed}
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
                    className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors hover:text-foreground'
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
