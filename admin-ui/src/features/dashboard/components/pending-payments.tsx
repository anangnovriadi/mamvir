import { format } from 'date-fns'
import { Link } from '@tanstack/react-router'
import { ArrowRight01Icon, Invoice01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/features/orders/data/labels'
import { PayButton } from '@/features/payments/components/pay-button'
import { type StudentDashboard } from '../data/dashboard-api'

type Props = { invoices: StudentDashboard['unpaidInvoices'] }

/** Pengingat tagihan yang bisa dibayar sekarang, tampil di atas dashboard user. */
export function PendingPayments({ invoices }: Props) {
  if (invoices.length === 0) return null
  // daftar dibatasi 5; sisanya di Tagihan Saya
  const more = invoices.length >= 5

  return (
    <section className='overflow-hidden rounded-sm border border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'>
      <div className='flex items-start gap-3 px-5 py-4'>
        <span className='flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'>
          <HugeiconsIcon icon={Invoice01Icon} className='size-[18px]' />
        </span>
        <div className='min-w-0'>
          <h2 className='font-semibold text-amber-950 dark:text-amber-100'>
            {invoices.length} tagihan menunggu pembayaran
          </h2>
          <p className='text-sm text-amber-900/80 dark:text-amber-200/80'>
            Pembayaran Awal memulai pengerjaan, Pembayaran Akhir membuka file
            hasil.
          </p>
        </div>
      </div>
      <ul className='divide-y divide-amber-200/70 border-t border-amber-200/70 bg-background/70 dark:divide-amber-900 dark:border-amber-900'>
        {invoices.map((invoice) => (
          <li
            key={invoice.id}
            className='flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3'
          >
            <div className='min-w-0 flex-1'>
              <p className='truncate font-medium'>
                {invoice.order.serviceName}
              </p>
              <div className='mt-0.5 flex items-center gap-2 text-xs text-muted-foreground'>
                <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap'>
                  {invoice.order.code}
                </span>
                <span>
                  {invoice.stage === 'initial'
                    ? 'Pembayaran Awal (50%)'
                    : invoice.stage === 'final'
                      ? 'Pembayaran Akhir, hasil sudah dikirim'
                      : `Ditagihkan ${format(new Date(invoice.createdAt), 'd MMM yyyy', { locale: localeId })}`}
                </span>
              </div>
            </div>
            <p className='font-semibold tabular-nums'>
              {formatRupiah(invoice.amountDue)}
            </p>
            <PayButton size='sm' className='w-24' invoiceId={invoice.id}>
              Bayar
            </PayButton>
            <Button
              size='icon'
              variant='ghost'
              className='size-8 text-muted-foreground'
              asChild
            >
              <Link
                to='/my-services/$orderId'
                params={{ orderId: invoice.order.id }}
              >
                <HugeiconsIcon icon={ArrowRight01Icon} className='size-4' />
                <span className='sr-only'>Lihat pesanan</span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      {more && (
        <Link
          to='/my-invoices'
          className='block border-t border-amber-200/70 bg-background/70 px-5 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground dark:border-amber-900'
        >
          Lihat semua di Tagihan Saya
        </Link>
      )}
    </section>
  )
}
