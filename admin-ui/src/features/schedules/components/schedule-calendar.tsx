import { useEffect, useRef, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  format,
  isSameDay,
  isSameMonth,
  isToday,
} from 'date-fns'
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  CalendarCheckIn01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { chipStyle } from '../data/format'
import { type Schedule } from '../data/schedules-api'
import { GoogleMeetLogo } from './google-meet'

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
// ukuran isi sel (px) untuk menghitung berapa sesi yang muat
const CELL_HEADER = 40 // padding atas bawah, angka tanggal, dan jarak
const CHIP_HEIGHT = 24 // chip sesi beserta jarak
const MORE_HEIGHT = 18 // baris "+N lainnya"

/** Banyak chip yang muat di tinggi sel; sisanya diringkas jadi "+N lainnya". */
function fitChips(total: number, rowHeight: number) {
  const space = rowHeight - CELL_HEADER + 4
  if (total * CHIP_HEIGHT <= space) return total
  return Math.max(0, Math.floor((space - MORE_HEIGHT) / CHIP_HEIGHT))
}

type Props = {
  month: Date
  gridStart: Date
  gridEnd: Date
  schedules: Schedule[]
  loading: boolean
  selected: Date
  summary?: { today: number; week: number }
  onMonthChange: (month: Date) => void
  onSelect: (day: Date) => void
}

/** Kalender bulan yang mengisi tinggi yang tersedia; klik tanggal untuk melihat agendanya. */
export function ScheduleCalendar({
  month,
  gridStart,
  gridEnd,
  schedules,
  loading,
  selected,
  summary,
  onMonthChange,
  onSelect,
}: Props) {
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })
  const weeks = days.length / 7
  const gridRef = useRef<HTMLDivElement>(null)
  const [rowHeight, setRowHeight] = useState(0)

  // tinggi sel berubah mengikuti layar, jadi jumlah chip dihitung ulang saat ukuran berubah
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const observer = new ResizeObserver(([entry]) =>
      setRowHeight(entry.contentRect.height / weeks)
    )
    observer.observe(grid)
    return () => observer.disconnect()
  }, [weeks])

  return (
    <div className='flex min-h-[32rem] flex-col overflow-hidden rounded-sm border bg-card lg:min-h-0'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3'>
        <h2 className='text-base font-semibold capitalize'>
          {format(month, 'MMMM yyyy', { locale: localeId })}
        </h2>
        {summary && (
          // di HP turun ke baris kedua, judul bulan sebaris dengan navigasi
          <div className='flex flex-wrap items-center gap-1.5 max-sm:order-last max-sm:w-full'>
            {[
              {
                icon: CalendarCheckIn01Icon,
                value: summary.today,
                label: 'hari ini',
              },
              {
                icon: Calendar03Icon,
                value: summary.week,
                label: 'dalam 7 hari',
              },
            ].map((item) => (
              <span
                key={item.label}
                className='inline-flex items-center gap-1.5 rounded-sm bg-muted px-2 py-1 text-xs text-muted-foreground'
              >
                <HugeiconsIcon icon={item.icon} className='size-3.5' />
                <span>
                  <span className='font-semibold text-foreground tabular-nums'>
                    {item.value} sesi
                  </span>{' '}
                  {item.label}
                </span>
              </span>
            ))}
          </div>
        )}
        {loading && <Spinner className='size-4 text-muted-foreground' />}
        <div className='ms-auto flex items-center gap-1'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => {
              onMonthChange(new Date())
              onSelect(new Date())
            }}
          >
            Hari ini
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            onClick={() => onMonthChange(addMonths(month, -1))}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className='size-4' />
            <span className='sr-only'>Bulan sebelumnya</span>
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            onClick={() => onMonthChange(addMonths(month, 1))}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} className='size-4' />
            <span className='sr-only'>Bulan berikutnya</span>
          </Button>
        </div>
      </div>

      <div className='grid grid-cols-7 border-b bg-muted/40'>
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className='py-1.5 text-center text-xs font-medium text-muted-foreground'
          >
            {day}
          </div>
        ))}
      </div>

      {/* baris minggu membagi tinggi yang tersedia sama rata */}
      <div
        ref={gridRef}
        className='grid min-h-0 flex-1 grid-cols-7'
        style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {days.map((day, index) => {
          const items = schedules.filter((s) =>
            isSameDay(new Date(s.startsAt), day)
          )
          const visible = items.slice(
            0,
            rowHeight ? fitChips(items.length, rowHeight) : 2
          )
          const hidden = items.length - visible.length
          const inMonth = isSameMonth(day, month)
          const active = isSameDay(day, selected)
          return (
            <button
              key={day.toISOString()}
              type='button'
              onClick={() => onSelect(day)}
              aria-pressed={active}
              aria-label={`${format(day, 'd MMMM yyyy', { locale: localeId })}, ${items.length} sesi`}
              className={cn(
                'flex min-h-0 flex-col gap-1 overflow-hidden p-1.5 text-start transition-colors',
                index % 7 !== 6 && 'border-e',
                index < days.length - 7 && 'border-b',
                // latar per tanggal: biasa putih, akhir pekan sedikit abu, luar bulan lebih redup
                inMonth && index % 7 < 5 && 'bg-card hover:bg-muted/40',
                inMonth && index % 7 >= 5 && 'bg-muted/20 hover:bg-muted/50',
                !inMonth &&
                  'bg-muted/50 text-muted-foreground/70 hover:bg-muted/70',
                // tanggal terpilih: biru lembut yang tetap saat disorot
                active &&
                  'bg-sky-50 text-foreground hover:bg-sky-50 dark:bg-sky-950/40 dark:hover:bg-sky-950/40'
              )}
            >
              <span
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums',
                  !isToday(day) && inMonth && 'font-medium',
                  isToday(day) &&
                    'bg-primary font-semibold text-primary-foreground',
                  active &&
                    !isToday(day) &&
                    'bg-sky-100 font-semibold text-sky-800 ring-1 ring-sky-300 dark:bg-sky-900 dark:text-sky-100 dark:ring-sky-700'
                )}
              >
                {/* angka sebagai teks SVG agar presisi di tengah lingkaran */}
                <svg aria-hidden='true' className='size-full overflow-visible'>
                  <text
                    x='50%'
                    y='50%'
                    dy='0.36em'
                    textAnchor='middle'
                    fill='currentColor'
                    textRendering='geometricPrecision'
                  >
                    {format(day, 'd')}
                  </text>
                </svg>
              </span>
              {/* layar kecil: titik saja */}
              {items.length > 0 && (
                <span className='flex gap-0.5 px-1 sm:hidden'>
                  {items.slice(0, 3).map((s) => (
                    <span
                      key={s.id}
                      className={cn(
                        'size-1.5 rounded-full border',
                        chipStyle(s)
                      )}
                    />
                  ))}
                </span>
              )}
              <span className='hidden min-h-0 flex-col gap-1 sm:flex'>
                {visible.map((schedule) => (
                  <span
                    key={schedule.id}
                    className={cn(
                      'shrink-0 truncate rounded-sm border px-1.5 py-0.5 text-[11px] leading-tight',
                      chipStyle(schedule)
                    )}
                  >
                    <GoogleMeetLogo className='me-1 inline size-3 align-[-2px]' />
                    <span className='font-medium tabular-nums'>
                      {format(new Date(schedule.startsAt), 'HH.mm')}
                    </span>{' '}
                    {schedule.title}
                  </span>
                ))}
                {hidden > 0 && (
                  <span
                    className={cn(
                      'shrink-0 text-[11px] leading-tight font-medium',
                      visible.length === 0
                        ? 'self-start rounded-sm border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200'
                        : 'px-1.5 text-muted-foreground'
                    )}
                  >
                    {visible.length === 0
                      ? `${items.length} sesi`
                      : `+${hidden} lainnya`}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
