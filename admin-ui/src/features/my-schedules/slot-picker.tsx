import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { DatePicker } from '@/components/date-picker'
import { useSlots } from '@/features/schedules/data/schedules-api'

// lama satu sesi, sama dengan SLOT_MINUTES di backend
const SESSION_MINUTES = 60

/** "19:00" -> "19.00 - 20.00" */
function slotRange(time: string) {
  const [h, m] = time.split(':').map(Number)
  const end = h * 60 + m + SESSION_MINUTES
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(h)}.${pad(m)} - ${pad(Math.floor(end / 60) % 24)}.${pad(end % 60)}`
}

type Props = {
  /** startsAt (ISO) slot terpilih. */
  value: string | null
  onChange: (startsAt: string | null) => void
  /** Sesi yang sedang dipindah, agar waktunya sendiri tidak dianggap terisi. */
  excludeScheduleId?: string
}

/**
 * User memilih tanggal lalu jam dari slot yang dibuka admin.
 * Jam yang sudah dipilih mahasiswa lain tampil tetapi tidak bisa dipilih.
 */
export function SlotPicker({ value, onChange, excludeScheduleId }: Props) {
  const { data: days, isLoading, isError } = useSlots(excludeScheduleId)
  const [date, setDate] = useState('')

  if (isLoading) {
    return (
      <div className='grid gap-3'>
        <Skeleton className='h-9' />
        <Skeleton className='h-16' />
      </div>
    )
  }
  if (isError) {
    return (
      <p className='rounded-sm border bg-muted/40 px-3 py-4 text-center text-sm text-muted-foreground'>
        Jam tersedia belum bisa dimuat. Tutup lalu coba lagi.
      </p>
    )
  }

  // tanggal yang masih punya setidaknya satu jam kosong
  const open = new Set(
    (days ?? [])
      .filter((day) => day.slots.some((slot) => slot.available))
      .map((day) => day.date)
  )
  if (open.size === 0) {
    return (
      <p className='rounded-sm border bg-muted/40 px-3 py-4 text-center text-sm text-muted-foreground'>
        Belum ada jam tersedia dalam 30 hari ke depan. Tanyakan jadwal lewat
        diskusi pesanan.
      </p>
    )
  }

  const selectedDay = days?.find((day) => day.date === date)

  return (
    <div className='grid gap-4'>
      <div className='grid gap-2'>
        <label htmlFor='slot-date' className='text-sm font-medium'>
          Tanggal
        </label>
        <DatePicker
          id='slot-date'
          placeholder='Pilih tanggal'
          selected={date ? parseISO(date) : undefined}
          disabled={(day) => !open.has(format(day, 'yyyy-MM-dd'))}
          onSelect={(picked) => {
            setDate(picked ? format(picked, 'yyyy-MM-dd') : '')
            onChange(null)
          }}
        />
      </div>

      {selectedDay && (
        <div className='grid gap-2'>
          <p className='text-sm font-medium'>
            Jam{' '}
            <span className='font-normal text-muted-foreground'>
              (WIB, {SESSION_MINUTES} menit)
            </span>
          </p>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
            {selectedDay.slots.map((slot) => {
              const selected = value === slot.startsAt
              return (
                <button
                  key={slot.startsAt}
                  type='button'
                  disabled={!slot.available}
                  aria-pressed={selected}
                  onClick={() => onChange(slot.startsAt)}
                  className={cn(
                    'flex h-11 flex-col items-center justify-center rounded-sm border text-sm tabular-nums transition-colors',
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : slot.available
                        ? 'bg-background hover:bg-accent hover:text-accent-foreground'
                        : 'cursor-not-allowed bg-muted/50 text-muted-foreground'
                  )}
                >
                  <span className={cn(!slot.available && 'line-through')}>
                    {slotRange(slot.time)}
                  </span>
                  {!slot.available && (
                    <span className='text-[10px] leading-none'>Terisi</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
