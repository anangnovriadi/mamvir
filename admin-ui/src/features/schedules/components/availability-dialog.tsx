import { useState } from 'react'
import { format, parseISO, startOfDay } from 'date-fns'
import {
  ArrowTurnBackwardIcon,
  Delete02Icon,
  PlusSignIcon,
  CalendarSetting01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DatePicker } from '@/components/date-picker'
import {
  type AvailabilityDay,
  type Closure,
  useAvailability,
  useSaveAvailability,
} from '../data/schedules-api'

const WEEKDAYS = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
]

const hours = (from: number, to: number) =>
  Array.from(
    { length: to - from + 1 },
    (_, i) => `${String(from + i).padStart(2, '0')}:00`
  )

/** Jam mulai yang bisa dibuka, 07.00 sampai 21.00 (sesi 60 menit), dikelompokkan. */
const PERIODS = [
  { label: 'Pagi', hours: hours(7, 10) },
  { label: 'Siang', hours: hours(11, 14) },
  { label: 'Sore', hours: hours(15, 17) },
  { label: 'Malam', hours: hours(18, 21) },
]

// hari buka hijau, jam terpilih biru, agar keduanya mudah dibedakan
const OPEN_DAY =
  'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
const PICKED_HOUR =
  'border-sky-600 bg-sky-600 font-semibold text-white shadow-xs dark:border-sky-500 dark:bg-sky-500'

const sorted = (times: string[]) => [...times].sort()

/** Tombol di header Jadwal: admin mengatur jam yang bisa dipilih user. */
export function AvailabilityButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size='sm' onClick={() => setOpen(true)}>
        <HugeiconsIcon icon={CalendarSetting01Icon} className='size-4' />
        Atur Jam Tersedia
      </Button>
      {open && <AvailabilityDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function AvailabilityDialog({ onClose }: { onClose: () => void }) {
  const { data, isLoading } = useAvailability()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Atur Jam Tersedia</DialogTitle>
          <DialogDescription>
            User hanya bisa memilih jam aktif, tiap sesi 60 menit (WIB). Jam
            yang sudah dipilih tertutup untuk user lain, dan tanggal libur
            menutup semua jam di hari itu.
          </DialogDescription>
        </DialogHeader>
        {isLoading || !data ? (
          <div className='grid gap-2'>
            {WEEKDAYS.map((day) => (
              <Skeleton key={day} className='h-12' />
            ))}
          </div>
        ) : (
          <AvailabilityForm
            initialDays={data.days}
            initialClosures={data.closures}
            defaults={data.defaults}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AvailabilityForm({
  initialDays,
  initialClosures,
  defaults,
  onClose,
}: {
  initialDays: AvailabilityDay[]
  initialClosures: Closure[]
  defaults: AvailabilityDay[]
  onClose: () => void
}) {
  const save = useSaveAvailability()
  const [days, setDays] = useState(initialDays)
  const [closures, setClosures] = useState(initialClosures)
  const [tab, setTab] = useState('week')

  const setTimes = (weekday: number, times: string[]) =>
    setDays((prev) =>
      prev.map((day) =>
        day.weekday === weekday ? { ...day, times: sorted(times) } : day
      )
    )

  const toggleHour = (day: AvailabilityDay, hour: string) =>
    setTimes(
      day.weekday,
      day.times.includes(hour)
        ? day.times.filter((time) => time !== hour)
        : [...day.times, hour]
    )

  const total = days.reduce((sum, day) => sum + day.times.length, 0)
  const activeDays = days.filter((day) => day.times.length > 0).length

  async function submit() {
    try {
      await save.mutateAsync({ days, closures })
      toast.success('Jam tersedia dan tanggal libur disimpan.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan jam tersedia.'))
    }
  }

  return (
    <>
      <Tabs value={tab} onValueChange={setTab} className='gap-3'>
        <TabsList className='w-full'>
          <TabsTrigger value='week' className='flex-1'>
            Jam Mingguan
          </TabsTrigger>
          <TabsTrigger value='closures' className='flex-1'>
            Tanggal Libur
            {closures.length > 0 && (
              <span className='inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-100 px-1.5 text-xs font-semibold text-rose-700 tabular-nums dark:bg-rose-500/15 dark:text-rose-300'>
                {closures.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value='week' className='grid gap-3'>
          <div className='flex flex-wrap items-center gap-x-5 gap-y-3 rounded-sm border bg-muted/50 px-4 py-3'>
            <div className='flex items-center gap-5'>
              <div>
                <p className='text-lg leading-none font-semibold tabular-nums'>
                  {total}
                </p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  sesi per minggu
                </p>
              </div>
              <div className='h-8 w-px bg-border' />
              <div>
                <p className='text-lg leading-none font-semibold tabular-nums'>
                  {activeDays}
                </p>
                <p className='mt-1 text-xs text-muted-foreground'>hari buka</p>
              </div>
            </div>
            {/* sekilas hari mana yang buka */}
            <div className='ms-auto flex gap-1'>
              {days.map((day) => (
                <span
                  key={day.weekday}
                  title={WEEKDAYS[day.weekday - 1]}
                  className={cn(
                    'flex h-7 w-9 items-center justify-center rounded-sm border text-[11px] font-medium',
                    day.times.length
                      ? OPEN_DAY
                      : 'border-dashed text-muted-foreground'
                  )}
                >
                  {WEEKDAYS[day.weekday - 1].slice(0, 3)}
                </span>
              ))}
            </div>
          </div>

          <div className='-mx-1 grid max-h-[48vh] gap-2 overflow-y-auto px-1'>
            {days.map((day) => {
              const active = day.times.length > 0
              return (
                <div
                  key={day.weekday}
                  className={cn(
                    'rounded-sm border transition-colors',
                    active ? 'bg-card' : 'border-dashed bg-muted/30'
                  )}
                >
                  <div className='flex items-center gap-3 px-3 py-2.5'>
                    <Switch
                      id={`day-${day.weekday}`}
                      checked={active}
                      className='data-[state=checked]:bg-emerald-500'
                      onCheckedChange={(checked) =>
                        setTimes(day.weekday, checked ? ['19:00'] : [])
                      }
                    />
                    <label
                      htmlFor={`day-${day.weekday}`}
                      className={cn(
                        'flex-1 text-sm font-medium',
                        !active && 'text-muted-foreground'
                      )}
                    >
                      {WEEKDAYS[day.weekday - 1]}
                    </label>
                    <span
                      className={cn(
                        'rounded-sm border px-2 py-0.5 text-[11px] font-medium tabular-nums',
                        active
                          ? OPEN_DAY
                          : 'border-dashed text-muted-foreground'
                      )}
                    >
                      {active ? `${day.times.length} sesi` : 'Libur'}
                    </span>
                  </div>
                  {active && (
                    <div className='grid grid-cols-2 gap-x-4 gap-y-3 border-t px-3 py-3 sm:grid-cols-4'>
                      {PERIODS.map((period) => (
                        <div key={period.label} className='grid gap-1.5'>
                          <span className='text-[11px] font-medium tracking-wide text-muted-foreground uppercase'>
                            {period.label}
                          </span>
                          <div className='grid grid-cols-2 gap-1.5'>
                            {period.hours.map((hour) => {
                              const on = day.times.includes(hour)
                              return (
                                <button
                                  key={hour}
                                  type='button'
                                  aria-pressed={on}
                                  onClick={() => toggleHour(day, hour)}
                                  className={cn(
                                    'h-8 rounded-sm border text-xs tabular-nums transition-colors',
                                    on
                                      ? PICKED_HOUR
                                      : 'border-transparent bg-muted/60 text-muted-foreground hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 dark:hover:border-sky-900 dark:hover:bg-sky-950 dark:hover:text-sky-300'
                                  )}
                                >
                                  {hour.replace(':', '.')}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value='closures'>
          <ClosuresEditor closures={closures} onChange={setClosures} />
        </TabsContent>
      </Tabs>

      <DialogFooter className='sm:justify-between'>
        {tab === 'week' ? (
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              setDays(defaults)
              toast.info('Jam default dipasang. Tekan Simpan untuk menerapkan.')
            }}
          >
            <HugeiconsIcon icon={ArrowTurnBackwardIcon} className='size-4' />
            Pakai Default
          </Button>
        ) : (
          <span />
        )}
        <div className='flex flex-col-reverse gap-2 sm:flex-row'>
          <Button type='button' variant='outline' onClick={onClose}>
            Batal
          </Button>
          <Button type='button' onClick={submit} disabled={save.isPending}>
            {save.isPending && <Spinner />}
            Simpan
          </Button>
        </div>
      </DialogFooter>
    </>
  )
}

/** Tanggal tertentu mentor libur; jam mingguan di tanggal itu ditutup. */
function ClosuresEditor({
  closures,
  onChange,
}: {
  closures: Closure[]
  onChange: (closures: Closure[]) => void
}) {
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const taken = new Set(closures.map((closure) => closure.date))

  function add() {
    if (!date || taken.has(date)) return
    onChange(
      [...closures, { date, note: note.trim() || null }].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
    )
    setDate('')
    setNote('')
  }

  return (
    <div className='grid gap-3'>
      <div className='grid gap-2 sm:grid-cols-[1fr_1fr_auto]'>
        <DatePicker
          placeholder='Pilih tanggal'
          selected={date ? parseISO(date) : undefined}
          disabled={[
            { before: startOfDay(new Date()) },
            (day) => taken.has(format(day, 'yyyy-MM-dd')),
          ]}
          onSelect={(picked) =>
            setDate(picked ? format(picked, 'yyyy-MM-dd') : '')
          }
        />
        <Input
          value={note}
          maxLength={100}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              add()
            }
          }}
          placeholder='Keterangan (opsional)'
        />
        <Button type='button' disabled={!date} onClick={add}>
          <HugeiconsIcon icon={PlusSignIcon} className='size-4' />
          Tambah
        </Button>
      </div>

      <div className='max-h-[40vh] overflow-y-auto rounded-sm border'>
        {closures.length === 0 ? (
          <p className='px-4 py-8 text-center text-sm text-muted-foreground'>
            Belum ada tanggal libur. Semua tanggal mengikuti Jam Mingguan.
          </p>
        ) : (
          <ul className='divide-y'>
            {closures.map((closure) => {
              const day = parseISO(closure.date)
              return (
                <li
                  key={closure.date}
                  className='flex items-center gap-3 px-3 py-2.5'
                >
                  {/* tanggal ala lembar kalender */}
                  <div className='flex w-11 shrink-0 flex-col items-center overflow-hidden rounded-sm border border-rose-200 dark:border-rose-900'>
                    <span className='w-full bg-rose-50 py-0.5 text-center text-[10px] font-medium text-rose-700 uppercase dark:bg-rose-950 dark:text-rose-300'>
                      {format(day, 'MMM', { locale: localeId })}
                    </span>
                    <span className='py-0.5 text-base leading-tight font-semibold tabular-nums'>
                      {format(day, 'd')}
                    </span>
                  </div>
                  <div className='min-w-0 flex-1'>
                    <p className='text-sm font-medium'>
                      {format(day, 'EEEE, d MMMM yyyy', { locale: localeId })}
                    </p>
                    <p className='truncate text-xs text-muted-foreground'>
                      {closure.note ?? 'Tanpa keterangan'}
                    </p>
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    className='size-8 shrink-0 text-muted-foreground hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:border-rose-900 dark:hover:bg-rose-950 dark:hover:text-rose-300'
                    onClick={() =>
                      onChange(closures.filter((c) => c.date !== closure.date))
                    }
                  >
                    <HugeiconsIcon icon={Delete02Icon} className='size-4' />
                    <span className='sr-only'>Hapus tanggal libur</span>
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
