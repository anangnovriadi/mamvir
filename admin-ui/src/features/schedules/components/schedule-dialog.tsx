import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/date-picker'
import {
  type Schedule,
  useCreateSchedule,
  useGoogleStatus,
  useSchedulableOrders,
  useUpdateSchedule,
} from '../data/schedules-api'
import { GoogleMeetLogo } from './google-meet'

const DURATIONS = [30, 45, 60, 90, 120, 180]

/** Pilihan jam tiap 30 menit, 06.00 sampai 22.00 (jam sesi lama tetap tersedia). */
function timeOptions(current: string) {
  const options: string[] = []
  for (let minutes = 6 * 60; minutes <= 22 * 60; minutes += 30) {
    const h = String(Math.floor(minutes / 60)).padStart(2, '0')
    const m = String(minutes % 60).padStart(2, '0')
    options.push(`${h}:${m}`)
  }
  if (current && !options.includes(current)) options.push(current)
  return options.sort()
}

function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes} menit`
  const hours = minutes / 60
  return `${hours.toLocaleString('id-ID')} jam`
}

/** Buat sesi baru (schedule null) atau ubah sesi. Pakai key agar state segar. */
type Props = {
  schedule: Schedule | null
  /** Tanggal awal (yyyy-MM-dd) saat membuat dari kalender. */
  defaultDate?: string
  onClose: () => void
}

export function ScheduleDialog({ schedule, defaultDate, onClose }: Props) {
  const isEdit = schedule !== null
  const start = schedule ? new Date(schedule.startsAt) : null
  const { data: orders = [], isLoading } = useSchedulableOrders(!isEdit)
  const createSchedule = useCreateSchedule()
  const updateSchedule = useUpdateSchedule()

  const [orderId, setOrderId] = useState(schedule?.order.id ?? '')
  const [title, setTitle] = useState(schedule?.title ?? '')
  const [date, setDate] = useState(
    start ? format(start, 'yyyy-MM-dd') : (defaultDate ?? '')
  )
  const [time, setTime] = useState(start ? format(start, 'HH:mm') : '19:00')
  const [duration, setDuration] = useState(
    String(schedule?.durationMinutes ?? 60)
  )
  const [location, setLocation] = useState(schedule?.location ?? '')
  const [notes, setNotes] = useState(schedule?.notes ?? '')
  const saving = createSchedule.isPending || updateSchedule.isPending
  const { data: google } = useGoogleStatus()

  function pickOrder(id: string) {
    setOrderId(id)
    // judul bawaan dari layanan, bisa diubah
    const order = orders.find((o) => o.id === id)
    if (order && !title.trim()) setTitle(`Sesi ${order.serviceName}`)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    // tanggal dan jam dari input mengikuti zona waktu perangkat admin
    const startsAt = new Date(`${date}T${time}`).toISOString()
    const fields = {
      title: title.trim(),
      startsAt,
      durationMinutes: Number(duration),
      // semua sesi memakai Google Meet
      mode: 'online' as const,
      location: location.trim() || null,
      notes: notes.trim() || null,
    }
    try {
      if (isEdit) {
        await updateSchedule.mutateAsync({ id: schedule.id, ...fields })
        toast.success('Jadwal diperbarui.')
      } else {
        await createSchedule.mutateAsync({ orderId, ...fields })
        toast.success('Jadwal ditambahkan.')
      }
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan jadwal.'))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-lg'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? 'Ubah Jadwal' : 'Tambah Jadwal'}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? `${schedule.order.code} untuk ${schedule.customer.name}.`
                : 'Atur sesi untuk pesanan yang sudah lunas. User melihat jadwal ini di detail pesanannya.'}
            </DialogDescription>
          </DialogHeader>

          {!isEdit && (
            <div className='grid gap-2'>
              <label htmlFor='schedule-order' className='text-sm font-medium'>
                Pesanan
              </label>
              <Select value={orderId} onValueChange={pickOrder}>
                <SelectTrigger id='schedule-order' className='w-full'>
                  <SelectValue
                    placeholder={
                      isLoading
                        ? 'Memuat pesanan...'
                        : orders.length === 0
                          ? 'Belum ada pesanan lunas'
                          : 'Pilih pesanan'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {orders.map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      {order.code} · {order.serviceName} · {order.customerName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className='grid gap-2'>
            <label htmlFor='schedule-title' className='text-sm font-medium'>
              Judul sesi
            </label>
            <Input
              id='schedule-title'
              value={title}
              maxLength={150}
              onChange={(event) => setTitle(event.target.value)}
              placeholder='Contoh: Bimbingan bagian metode penelitian'
            />
          </div>

          <div className='grid gap-2'>
            <label htmlFor='schedule-date' className='text-sm font-medium'>
              Tanggal
            </label>
            <DatePicker
              id='schedule-date'
              selected={date ? parseISO(date) : undefined}
              onSelect={(picked) =>
                setDate(picked ? format(picked, 'yyyy-MM-dd') : '')
              }
            />
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='grid gap-2'>
              <label htmlFor='schedule-time' className='text-sm font-medium'>
                Jam mulai
              </label>
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger id='schedule-time' className='w-full'>
                  <SelectValue placeholder='Pilih jam' />
                </SelectTrigger>
                <SelectContent className='max-h-64'>
                  {timeOptions(time).map((value) => (
                    <SelectItem key={value} value={value}>
                      {value.replace(':', '.')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <label
                htmlFor='schedule-duration'
                className='text-sm font-medium'
              >
                Durasi
              </label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger id='schedule-duration' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((minutes) => (
                    <SelectItem key={minutes} value={String(minutes)}>
                      {durationLabel(minutes)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='grid gap-2'>
            <label
              htmlFor='schedule-location'
              className='flex items-center gap-2 text-sm font-medium'
            >
              <GoogleMeetLogo />
              Link Google Meet{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <Input
              id='schedule-location'
              type='url'
              value={location}
              maxLength={500}
              onChange={(event) => setLocation(event.target.value)}
              placeholder='https://meet.google.com/abc-defg-hij'
            />
            <p className='text-xs text-muted-foreground'>
              {google?.connected
                ? 'Kosongkan, link Google Meet dibuat otomatis saat disimpan.'
                : 'Bisa diisi nanti. User melihat link ini di detail pesanannya.'}
            </p>
          </div>

          <div className='grid gap-2'>
            <label htmlFor='schedule-notes' className='text-sm font-medium'>
              Catatan{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <Textarea
              id='schedule-notes'
              rows={2}
              maxLength={2000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder='Contoh: siapkan draf terbaru dan daftar pertanyaan.'
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button
              type='submit'
              disabled={
                !title.trim() ||
                !date ||
                !time ||
                (!isEdit && !orderId) ||
                saving
              }
            >
              {saving && <Spinner />}
              {isEdit ? 'Simpan' : 'Tambah Jadwal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
