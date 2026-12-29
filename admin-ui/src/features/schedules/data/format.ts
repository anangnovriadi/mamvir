import { format, isToday, isTomorrow, isYesterday } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { type Schedule } from './schedules-api'

export const MODE_LABELS = { online: 'Online', offline: 'Tatap Muka' } as const

export const STATUS_LABELS = {
  scheduled: 'Terjadwal',
  done: 'Selesai',
  cancelled: 'Dibatalkan',
} as const

/** "19.00 - 20.00" */
export function timeRange(schedule: Pick<Schedule, 'startsAt' | 'endsAt'>) {
  return `${format(new Date(schedule.startsAt), 'HH.mm')} - ${format(new Date(schedule.endsAt), 'HH.mm')}`
}

export function dayLabel(date: Date) {
  if (isToday(date)) return 'Hari ini'
  if (isTomorrow(date)) return 'Besok'
  if (isYesterday(date)) return 'Kemarin'
  return format(date, 'EEEE, d MMMM yyyy', { locale: localeId })
}

export function isUrl(value: string | null) {
  return !!value && /^https?:\/\//i.test(value)
}

/** Ganti jadwal paling lambat 24 jam sebelum sesi, dan tidak ada permintaan yang menunggu. */
export function canReschedule(schedule: Schedule) {
  return (
    schedule.status === 'scheduled' &&
    schedule.reschedule?.status !== 'pending' &&
    new Date(schedule.startsAt).getTime() - Date.now() >= 24 * 60 * 60 * 1000
  )
}

/** Masih berstatus terjadwal tapi waktunya sudah lewat. */
export function isPast(schedule: Schedule) {
  return (
    schedule.status === 'scheduled' &&
    new Date(schedule.endsAt).getTime() <= Date.now()
  )
}

/** Warna sesi: terjadwal biru; lewat, selesai, atau batal abu-abu. */
export function chipStyle(schedule: Schedule) {
  if (schedule.status === 'scheduled' && !isPast(schedule))
    return 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200'
  return cn(
    'border-border bg-muted text-muted-foreground',
    schedule.status === 'cancelled' && 'line-through'
  )
}
