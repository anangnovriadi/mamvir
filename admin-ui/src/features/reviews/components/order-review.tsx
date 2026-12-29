import { useState } from 'react'
import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrderReview } from '../data/reviews-api'
import { ReviewDialog } from './review-dialog'
import { StarRating } from './star-rating'

type Props = {
  order: { id: string; code: string; serviceName: string }
  mode: 'user' | 'admin'
}

/** Ulasan di detail pesanan selesai: ajakan memberi ulasan (user) atau isi ulasan. */
export function OrderReview({ order, mode }: Props) {
  const { data: review, isLoading } = useOrderReview(order.id)
  const [editing, setEditing] = useState(false)

  if (isLoading) return <Skeleton className='h-16 w-full' />

  return (
    <>
      {review ? (
        <div className='space-y-1.5'>
          <div className='flex items-center justify-between gap-2'>
            <StarRating value={review.rating} />
            {mode === 'user' && (
              <Button
                variant='ghost'
                size='sm'
                className='-me-2 h-7 text-xs text-muted-foreground'
                onClick={() => setEditing(true)}
              >
                Ubah
              </Button>
            )}
          </div>
          {review.comment && (
            <p className='text-sm whitespace-pre-wrap'>{review.comment}</p>
          )}
          <p className='text-xs text-muted-foreground'>
            {format(new Date(review.createdAt), 'd MMM yyyy', {
              locale: localeId,
            })}
          </p>
        </div>
      ) : mode === 'user' ? (
        <div className='rounded-sm border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900 dark:bg-amber-950/30'>
          <p className='text-sm font-medium'>Bagaimana layanan ini?</p>
          <p className='mt-0.5 text-xs text-muted-foreground'>
            Ulasan Anda membantu kami meningkatkan layanan.
          </p>
          <Button
            size='sm'
            className='mt-2.5 w-full'
            onClick={() => setEditing(true)}
          >
            Beri Ulasan
          </Button>
        </div>
      ) : (
        <p className='text-muted-foreground'>User belum memberi ulasan</p>
      )}
      {editing && (
        <ReviewDialog
          order={order}
          review={review}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}
