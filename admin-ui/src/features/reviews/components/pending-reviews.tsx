import { useState } from 'react'
import { StarIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { ReviewDialog } from './review-dialog'

type Pending = { orderId: string; code: string; serviceName: string }

/** Ajakan memberi ulasan untuk pesanan yang sudah selesai, di dashboard user. */
export function PendingReviews({ orders }: { orders: Pending[] }) {
  const [reviewing, setReviewing] = useState<Pending | null>(null)
  if (orders.length === 0) return null

  return (
    <section className='flex flex-wrap items-center gap-x-4 gap-y-3 rounded-sm border bg-card px-5 py-4'>
      <span className='flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-950'>
        <HugeiconsIcon icon={StarIcon} className='size-[18px] fill-amber-400' />
      </span>
      <div className='min-w-0 flex-1'>
        <p className='font-medium'>
          Bagaimana layanan {orders[0].serviceName}?
        </p>
        <p className='text-sm text-muted-foreground'>
          {orders.length > 1
            ? `Ada ${orders.length} pesanan selesai yang belum Anda ulas.`
            : 'Pesanan Anda sudah selesai. Beri ulasan singkat tentang layanan kami.'}
        </p>
      </div>
      <Button size='sm' onClick={() => setReviewing(orders[0])}>
        Beri Ulasan
      </Button>
      {reviewing && (
        <ReviewDialog
          order={{
            id: reviewing.orderId,
            code: reviewing.code,
            serviceName: reviewing.serviceName,
          }}
          onClose={() => setReviewing(null)}
        />
      )}
    </section>
  )
}
