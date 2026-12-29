import { useState } from 'react'
import { format } from 'date-fns'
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
import { type Schedule, useReviewReschedule } from '../data/schedules-api'

/** Permintaan ganti jadwal dari user di kartu agenda: setujui atau tolak dengan alasan. */
export function RescheduleReview({ schedule }: { schedule: Schedule }) {
  const review = useReviewReschedule()
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')
  const request = schedule.reschedule
  if (request?.status !== 'pending') return null

  const proposed = format(
    new Date(request.proposedStartsAt),
    'EEEE d MMM yyyy, HH.mm',
    { locale: localeId }
  )

  async function decide(action: 'approve' | 'reject') {
    if (!request) return
    try {
      await review.mutateAsync({
        requestId: request.id,
        action,
        note: action === 'reject' ? note.trim() : undefined,
      })
      toast.success(
        action === 'approve'
          ? 'Jadwal dipindah. User sudah diberi tahu.'
          : 'Permintaan ditolak. User sudah diberi tahu.'
      )
      setRejecting(false)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memproses permintaan.'))
    }
  }

  return (
    <div className='mt-3 rounded-sm border border-amber-200 bg-amber-50 p-2.5 text-xs dark:border-amber-900 dark:bg-amber-950/40'>
      <p className='font-medium text-amber-950 dark:text-amber-100'>
        {schedule.customer.name} minta pindah ke{' '}
        <span className='capitalize'>{proposed}</span>
      </p>
      {request.reason && (
        <p className='mt-0.5 text-amber-900/80 dark:text-amber-200/80'>
          {request.reason}
        </p>
      )}
      <div className='mt-2 flex gap-1.5'>
        <Button
          size='sm'
          className='h-7 px-2.5 text-xs'
          disabled={review.isPending}
          loading={review.isPending && !rejecting}
          onClick={() => decide('approve')}
        >
          Setujui
        </Button>
        <Button
          size='sm'
          variant='outline'
          className='h-7 bg-background px-2.5 text-xs'
          onClick={() => setRejecting(true)}
        >
          Tolak
        </Button>
      </div>

      <Dialog open={rejecting} onOpenChange={setRejecting}>
        <DialogContent className='sm:max-w-sm'>
          <DialogHeader>
            <DialogTitle>Tolak Ganti Jadwal</DialogTitle>
            <DialogDescription>
              Sesi tetap di jadwal semula. Beri tahu user alasannya.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            autoFocus
            rows={3}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder='Contoh: mentor tidak tersedia di jam itu, bisa pilih hari Rabu?'
            className='resize-none'
          />
          <DialogFooter>
            <Button variant='outline' onClick={() => setRejecting(false)}>
              Batal
            </Button>
            <Button
              variant='destructive'
              disabled={!note.trim() || review.isPending}
              onClick={() => decide('reject')}
            >
              {review.isPending && <Spinner />}
              Tolak
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
