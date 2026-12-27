import { useState } from 'react'
import { format, isToday } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Calendar03Icon,
  Copy01Icon,
  MoreHorizontalIcon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { chipStyle, STATUS_LABELS, isPast, isUrl } from '../data/format'
import {
  type Schedule,
  type ScheduleStatus,
  useDeleteSchedule,
  useUpdateSchedule,
} from '../data/schedules-api'
import { GoogleMeetLogo } from './google-meet'

type Props = {
  day: Date
  schedules: Schedule[]
  onEdit: (schedule: Schedule) => void
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

function statusText(schedule: Schedule) {
  if (isPast(schedule)) return 'Sudah lewat'
  return STATUS_LABELS[schedule.status]
}

/** Salin link Meet, juga untuk sesi yang sudah lewat. */
function CopyLinkButton({ link }: { link: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success('Link Meet disalin.')
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('Gagal menyalin link.')
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant='outline'
          size='icon'
          className='size-7 bg-background text-muted-foreground hover:text-foreground'
          onClick={copy}
        >
          <HugeiconsIcon
            icon={copied ? Tick02Icon : Copy01Icon}
            className='size-3.5'
          />
          <span className='sr-only'>Salin link</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>Salin link</TooltipContent>
    </Tooltip>
  )
}

/** Agenda tanggal terpilih, di samping kalender; isinya bisa digulir sendiri. */
export function ScheduleAgenda({ day, schedules, onEdit }: Props) {
  const [deleting, setDeleting] = useState<Schedule | null>(null)
  const updateSchedule = useUpdateSchedule()
  const deleteSchedule = useDeleteSchedule()
  // yang akan datang dulu (urut jam), yang sudah lewat, selesai, atau batal di bawah
  const isClosed = (schedule: Schedule) =>
    schedule.status !== 'scheduled' || isPast(schedule)
  const sorted = [...schedules].sort(
    (a, b) =>
      Number(isClosed(a)) - Number(isClosed(b)) ||
      new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
  )

  async function setStatus(schedule: Schedule, status: ScheduleStatus) {
    try {
      await updateSchedule.mutateAsync({ id: schedule.id, status })
      toast.success(
        status === 'done'
          ? 'Sesi ditandai selesai.'
          : status === 'cancelled'
            ? 'Sesi dibatalkan.'
            : 'Sesi dijadwalkan kembali.'
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengubah status sesi.'))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    try {
      await deleteSchedule.mutateAsync(deleting.id)
      toast.success('Jadwal dihapus.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menghapus jadwal.'))
    }
  }

  return (
    <aside className='flex min-h-0 flex-col overflow-hidden rounded-sm border bg-card'>
      <div className='flex items-center justify-between gap-3 border-b px-4 py-3'>
        <div className='min-w-0'>
          <p className='text-xs text-muted-foreground'>
            {isToday(day) ? 'Hari ini' : 'Agenda'}
          </p>
          <h2 className='truncate font-semibold capitalize'>
            {format(day, 'EEEE, d MMMM yyyy', { locale: localeId })}
          </h2>
        </div>
        {sorted.length > 0 && (
          <span className='shrink-0 rounded-sm bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums'>
            {sorted.length} sesi
          </span>
        )}
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto'>
        {sorted.length === 0 ? (
          <div className='flex h-full flex-col items-center justify-center gap-2 px-6 py-12 text-center'>
            <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
              <HugeiconsIcon icon={Calendar03Icon} className='size-5' />
            </div>
            <p className='text-sm font-medium'>Tidak ada sesi</p>
            <p className='text-sm text-muted-foreground'>
              Belum ada jadwal di tanggal ini.
            </p>
          </div>
        ) : (
          <ol className='px-4 py-3'>
            {sorted.map((schedule, index) => {
              const closed = isClosed(schedule)
              const last = index === sorted.length - 1
              return (
                <li key={schedule.id} className='relative flex gap-2'>
                  {/* kolom jam dengan garis waktu */}
                  <div className='w-9 shrink-0 pt-3 text-end leading-tight tabular-nums'>
                    <p
                      className={cn(
                        'text-xs font-semibold',
                        closed && 'text-muted-foreground'
                      )}
                    >
                      {format(new Date(schedule.startsAt), 'HH.mm')}
                    </p>
                    <p className='text-[11px] text-muted-foreground'>
                      {format(new Date(schedule.endsAt), 'HH.mm')}
                    </p>
                  </div>
                  <div className='relative flex w-3 shrink-0 justify-center'>
                    {!last && (
                      <span className='absolute top-5 -bottom-3 w-px bg-border' />
                    )}
                    <span
                      className={cn(
                        'relative mt-4 size-2.5 rounded-full ring-4 ring-card',
                        closed ? 'bg-slate-300 dark:bg-zinc-600' : 'bg-sky-500'
                      )}
                    />
                  </div>

                  <div className='mb-3 min-w-0 flex-1 rounded-sm border bg-card p-3'>
                    {/* status dan durasi di atas agar judul punya lebar penuh */}
                    <div className='-me-1.5 -mt-1 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2'>
                        <span
                          className={cn(
                            'rounded-sm border px-1.5 py-0.5 text-[11px] font-medium',
                            chipStyle(schedule)
                          )}
                        >
                          {statusText(schedule)}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {schedule.durationMinutes} menit
                        </span>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='size-7'
                          >
                            <HugeiconsIcon
                              icon={MoreHorizontalIcon}
                              className='size-4'
                            />
                            <span className='sr-only'>
                              Aksi {schedule.title}
                            </span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-48'>
                          <DropdownMenuItem onClick={() => onEdit(schedule)}>
                            Ubah
                          </DropdownMenuItem>
                          {schedule.status === 'scheduled' ? (
                            <>
                              <DropdownMenuItem
                                onClick={() => setStatus(schedule, 'done')}
                              >
                                Tandai Selesai
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setStatus(schedule, 'cancelled')}
                              >
                                Batalkan Sesi
                              </DropdownMenuItem>
                            </>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => setStatus(schedule, 'scheduled')}
                            >
                              Jadwalkan Kembali
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem asChild>
                            <Link
                              to='/orders/$orderId'
                              params={{ orderId: schedule.order.id }}
                            >
                              Lihat Pesanan
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant='destructive'
                            onClick={() => setDeleting(schedule)}
                          >
                            Hapus
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p
                      className={cn(
                        'mt-1.5 text-sm leading-snug font-medium',
                        closed && 'text-muted-foreground',
                        schedule.status === 'cancelled' && 'line-through'
                      )}
                    >
                      {schedule.title}
                    </p>
                    <div className='mt-2 flex min-w-0 items-center gap-2'>
                      <Avatar className='size-5'>
                        <AvatarFallback className='text-[10px] font-medium text-muted-foreground'>
                          {initials(schedule.customer.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className='min-w-0 flex-1 truncate text-xs'>
                        {schedule.customer.name}
                      </span>
                      <Link
                        to='/orders/$orderId'
                        params={{ orderId: schedule.order.id }}
                        className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide text-muted-foreground transition-colors hover:text-foreground'
                      >
                        {schedule.order.code}
                      </Link>
                    </div>

                    {schedule.notes && (
                      <p className='mt-2 text-xs whitespace-pre-wrap text-muted-foreground'>
                        {schedule.notes}
                      </p>
                    )}

                    {/* Google Meet: latar berbeda agar terpisah dari info sesi */}
                    <div className='-mx-3 mt-3 -mb-3 flex items-center gap-2 rounded-b-sm border-t bg-muted/50 px-3 py-2'>
                      <GoogleMeetLogo className='size-4 shrink-0' />
                      <p className='min-w-0 flex-1 truncate text-xs text-muted-foreground'>
                        {isUrl(schedule.location)
                          ? schedule.location!.replace(/^https?:\/\//, '')
                          : 'Belum ada link'}
                      </p>
                      {isUrl(schedule.location) && (
                        <CopyLinkButton link={schedule.location!} />
                      )}
                      {isUrl(schedule.location) && !closed ? (
                        <Button size='sm' className='h-7 px-3 text-xs' asChild>
                          <a
                            href={schedule.location!}
                            target='_blank'
                            rel='noreferrer'
                          >
                            Gabung
                          </a>
                        </Button>
                      ) : (
                        !isUrl(schedule.location) &&
                        !closed && (
                          <Button
                            size='sm'
                            variant='outline'
                            className='h-7 bg-background px-3 text-xs'
                            onClick={() => onEdit(schedule)}
                          >
                            Atur link
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title='Hapus Jadwal'
        desc={
          deleting
            ? `Sesi "${deleting.title}" akan dihapus dan tidak lagi terlihat oleh user.`
            : ''
        }
        confirmText='Hapus'
        destructive
        isLoading={deleteSchedule.isPending}
        handleConfirm={confirmDelete}
        className='sm:max-w-sm'
      />
    </aside>
  )
}
