import { useState } from 'react'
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
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { type Review, useSaveReview } from '../data/reviews-api'
import { StarRating } from './star-rating'

const RATING_LABELS = [
  '',
  'Kurang',
  'Cukup',
  'Baik',
  'Sangat baik',
  'Luar biasa',
]

type Props = {
  order: { id: string; code: string; serviceName: string }
  review?: Review | null
  onClose: () => void
}

/** User memberi atau mengubah ulasan untuk pesanan yang sudah selesai. */
export function ReviewDialog({ order, review, onClose }: Props) {
  const save = useSaveReview()
  const [rating, setRating] = useState(review?.rating ?? 0)
  const [comment, setComment] = useState(review?.comment ?? '')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!rating) return
    try {
      await save.mutateAsync({
        orderId: order.id,
        rating,
        comment: comment.trim() || null,
      })
      toast.success(
        review ? 'Ulasan diperbarui.' : 'Terima kasih atas ulasan Anda!'
      )
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan ulasan.'))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>{review ? 'Ubah Ulasan' : 'Beri Ulasan'}</DialogTitle>
            <DialogDescription>
              Bagaimana pengalaman Anda dengan layanan {order.serviceName} (
              {order.code})?
            </DialogDescription>
          </DialogHeader>
          <div
            className={cn(
              'flex flex-col items-center gap-2 rounded-sm border py-5 transition-colors',
              rating
                ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/30'
                : 'bg-muted/40'
            )}
          >
            <StarRating value={rating} onChange={setRating} size='lg' />
            {rating ? (
              <p className='flex items-center gap-2 text-sm'>
                <span className='font-semibold text-amber-700 dark:text-amber-300'>
                  {RATING_LABELS[rating]}
                </span>
                <span className='text-muted-foreground tabular-nums'>
                  {rating} dari 5
                </span>
              </p>
            ) : (
              <p className='text-sm text-muted-foreground'>
                Klik bintang untuk memberi nilai
              </p>
            )}
          </div>
          <div className='grid gap-2'>
            <label htmlFor='review-comment' className='text-sm font-medium'>
              Ceritakan pengalaman Anda{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <Textarea
              id='review-comment'
              rows={4}
              maxLength={1000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder='Contoh: mentor sabar menjelaskan analisis data, revisi jadi lebih terarah.'
              className='resize-none'
            />
          </div>
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button type='submit' disabled={!rating || save.isPending}>
              {save.isPending && <Spinner />}
              {review ? 'Simpan' : 'Kirim Ulasan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
