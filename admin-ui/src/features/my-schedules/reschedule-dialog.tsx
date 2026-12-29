import { useState } from 'react'
import { format } from 'date-fns'
import { useQueryClient } from '@tanstack/react-query'
import { id as localeId } from 'date-fns/locale'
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
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { timeRange } from '@/features/schedules/data/format'
import {
  type Schedule,
  useRequestReschedule,
} from '@/features/schedules/data/schedules-api'
import { SlotPicker } from './slot-picker'

type Props = { schedule: Schedule; onClose: () => void }

/** User mengusulkan jam lain yang tersedia; mentor menyetujui atau menolak. */
export function RescheduleDialog({ schedule, onClose }: Props) {
  const request = useRequestReschedule()
  const queryClient = useQueryClient()
  const [proposed, setProposed] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const unchanged = proposed === schedule.startsAt

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!proposed || unchanged) return
    try {
      await request.mutateAsync({
        scheduleId: schedule.id,
        proposedStartsAt: proposed,
        reason: reason.trim() || undefined,
      })
      toast.success('Permintaan ganti jadwal terkirim ke mentor.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengajukan ganti jadwal.'))
      // jam bisa saja baru diambil mahasiswa lain: muat ulang pilihan
      setProposed(null)
      void queryClient.invalidateQueries({ queryKey: ['schedules', 'slots'] })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>Ajukan Ganti Jadwal</DialogTitle>
            <DialogDescription>
              Pilih jam lain yang tersedia. Mentor akan menyetujui atau menolak
              usulan Anda.
            </DialogDescription>
          </DialogHeader>

          <div className='rounded-sm border bg-muted/40 px-4 py-3 text-sm'>
            <p className='text-xs text-muted-foreground'>Jadwal sekarang</p>
            <p className='font-medium'>{schedule.title}</p>
            <p className='text-muted-foreground'>
              {format(new Date(schedule.startsAt), 'EEEE, d MMMM yyyy', {
                locale: localeId,
              })}
              , {timeRange(schedule)}
            </p>
          </div>

          <SlotPicker
            value={proposed}
            onChange={setProposed}
            excludeScheduleId={schedule.id}
          />

          <div className='grid gap-2'>
            <label htmlFor='reschedule-reason' className='text-sm font-medium'>
              Alasan{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <Textarea
              id='reschedule-reason'
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder='Contoh: bentrok dengan jadwal ujian di kampus.'
              className='resize-none'
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button
              type='submit'
              disabled={!proposed || unchanged || request.isPending}
            >
              {request.isPending && <Spinner />}
              Kirim Permintaan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
