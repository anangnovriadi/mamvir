import { Link } from '@tanstack/react-router'
import { SquareLock01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'

type Props = { invoice: { id: string; code: string }; mode: 'user' | 'admin' }

/** Pengganti kotak tulis pesan selama tagihan belum dibayar. */
export function ChatLockNotice({ invoice, mode }: Props) {
  if (mode === 'admin') {
    return (
      <div className='flex flex-wrap items-center gap-3 rounded-sm border bg-muted/40 px-3 py-2.5'>
        <HugeiconsIcon
          icon={SquareLock01Icon}
          className='size-4 shrink-0 text-muted-foreground'
        />
        <p className='min-w-0 flex-1 text-sm text-muted-foreground'>
          Diskusi terbuka setelah user membayar tagihan {invoice.code}.
        </p>
        <Button size='sm' variant='outline' className='bg-background' asChild>
          <Link to='/invoices' search={{ search: invoice.code }}>
            Lihat Tagihan
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className='flex flex-wrap items-center gap-3 rounded-sm border border-amber-200 bg-amber-50/70 px-3 py-2.5 dark:border-amber-900 dark:bg-amber-950/30'>
      <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'>
        <HugeiconsIcon icon={SquareLock01Icon} className='size-4' />
      </span>
      <div className='min-w-0 flex-1'>
        <p className='text-sm font-medium text-amber-950 dark:text-amber-100'>
          Diskusi dibuka setelah tagihan dibayar
        </p>
        <p className='text-xs text-amber-900/80 dark:text-amber-200/80'>
          Bayar lewat tombol di bagian Pembayaran. Diskusi terbuka otomatis
          begitu pembayaran diterima.
        </p>
      </div>
    </div>
  )
}
