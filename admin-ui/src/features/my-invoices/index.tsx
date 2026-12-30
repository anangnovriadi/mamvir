import { useCallback, useState } from 'react'
import { format } from 'date-fns'
import { getRouteApi, Link } from '@tanstack/react-router'
import { Download01Icon, Invoice01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { InvoiceStatusBadge } from '@/features/invoices/components/invoice-status-badge'
import {
  type Invoice,
  type InvoiceStatus,
  type MyInvoiceCounts,
  downloadReceipt,
  useMyInvoiceCounts,
  useMyInvoices,
} from '@/features/invoices/data/invoices-api'
import { formatRupiah } from '@/features/orders/data/labels'
import { PayButton } from '@/features/payments/components/pay-button'
import { usePaymentWatcher } from '@/features/payments/data/payments-api'

const route = getRouteApi('/_authenticated/my-invoices/')
const PAGE_SIZE = 10

const TABS: {
  label: string
  value?: InvoiceStatus
  count: keyof MyInvoiceCounts
}[] = [
  { label: 'Semua', count: 'all' },
  { label: 'Belum Bayar', value: 'unpaid', count: 'unpaid' },
  { label: 'Dibayar 50%', value: 'partial', count: 'partial' },
  { label: 'Lunas', value: 'paid', count: 'paid' },
]

/** Isi keadaan kosong per tab. */
const EMPTY: Record<InvoiceStatus | 'all', { title: string; desc: string }> = {
  all: {
    title: 'Belum ada tagihan',
    desc: 'Tagihan muncul di sini setelah Anda memesan layanan.',
  },
  unpaid: {
    title: 'Tidak ada tagihan yang belum dibayar',
    desc: 'Tagihan baru yang menunggu pembayaran akan muncul di sini.',
  },
  partial: {
    title: 'Tidak ada tagihan Dibayar 50%',
    desc: 'Tagihan yang Pembayaran Awalnya sudah diterima dan menunggu Pembayaran Akhir akan muncul di sini.',
  },
  paid: {
    title: 'Belum ada tagihan lunas',
    desc: 'Tagihan yang sudah dibayar penuh beserta kwitansinya akan muncul di sini.',
  },
  void: {
    title: 'Tidak ada tagihan dibatalkan',
    desc: 'Tagihan dari pesanan yang dibatalkan akan muncul di sini.',
  },
}

const day = (value: string) =>
  format(new Date(value), 'd MMM yyyy', { locale: localeId })

/** Menu Tagihan Saya (user): semua tagihan, pembayaran, dan kwitansi. */
export function MyInvoices() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const page = search.page ?? 1
  const status = search.status

  const onChange = useCallback(
    (next: { page?: number; status?: InvoiceStatus }) =>
      navigate({
        search: (prev) => {
          const merged = { ...prev, ...next }
          return {
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            status: merged.status,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  return (
    <>
      <Header />
      <PageHeader title='Tagihan Saya' />
      <Main className='flex flex-col gap-6'>
        <InvoicesCard page={page} status={status} onChange={onChange} />
      </Main>
    </>
  )
}

function InvoicesCard({
  page,
  status,
  onChange,
}: {
  page: number
  status?: InvoiceStatus
  onChange: (next: { page?: number; status?: InvoiceStatus }) => void
}) {
  const { data, isLoading, isError, refetch } = useMyInvoices({
    page,
    limit: PAGE_SIZE,
    status,
  })
  const { data: counts } = useMyInvoiceCounts()
  const invoices = data?.data ?? []
  const meta = data?.meta

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='m-3 grid grid-cols-2 gap-1 rounded-md bg-muted p-1 sm:m-0 sm:flex sm:flex-wrap sm:rounded-none sm:border-b sm:bg-transparent sm:px-4 sm:py-3'>
        {TABS.map((tab) => (
          <Button
            key={tab.label}
            size='sm'
            variant='ghost'
            aria-pressed={status === tab.value}
            className={cn(
              'gap-2 font-normal text-muted-foreground',
              status === tab.value &&
                'bg-background font-medium text-foreground shadow-xs hover:bg-background sm:bg-muted sm:shadow-none sm:hover:bg-muted'
            )}
            onClick={() => onChange({ status: tab.value, page: 1 })}
          >
            {tab.label}
            <span
              className={cn(
                'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-medium tabular-nums',
                status === tab.value
                  ? 'bg-muted text-foreground sm:bg-background sm:shadow-xs'
                  : 'bg-background/70 text-muted-foreground sm:bg-muted'
              )}
            >
              {counts?.[tab.count] ?? 0}
            </span>
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className='grid gap-3 p-4'>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className='h-16' />
          ))}
        </div>
      ) : isError || invoices.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
          <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={Invoice01Icon} className='size-5' />
          </div>
          <p className='font-medium'>
            {isError ? 'Gagal memuat tagihan' : EMPTY[status ?? 'all'].title}
          </p>
          <p className='max-w-sm text-sm text-muted-foreground'>
            {isError
              ? 'Periksa koneksi ke server, lalu coba lagi.'
              : EMPTY[status ?? 'all'].desc}
          </p>
          {isError && (
            <Button
              variant='outline'
              size='sm'
              className='mt-1'
              onClick={() => refetch()}
            >
              Coba Lagi
            </Button>
          )}
        </div>
      ) : (
        <ul className='divide-y'>
          {invoices.map((invoice) => (
            <InvoiceRow key={invoice.id} invoice={invoice} />
          ))}
        </ul>
      )}

      {meta && meta.totalPages > 1 && (
        <div className='flex items-center justify-between gap-2 border-t px-4 py-3 text-sm text-muted-foreground'>
          <span>
            Halaman {meta.page} dari {meta.totalPages}
          </span>
          <div className='flex gap-2'>
            <Button
              size='sm'
              variant='outline'
              disabled={meta.page <= 1}
              onClick={() => onChange({ page: meta.page - 1 })}
            >
              Sebelumnya
            </Button>
            <Button
              size='sm'
              variant='outline'
              disabled={meta.page >= meta.totalPages}
              onClick={() => onChange({ page: meta.page + 1 })}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Keterangan tahap pembayaran di bawah nama layanan. */
function stageNote(invoice: Invoice) {
  const { installment, initialAmount, finalAmount, initialPaidAt } =
    invoice.payment
  if (invoice.status === 'paid' && invoice.paidAt) {
    return `Lunas ${day(invoice.paidAt)}${invoice.paymentMethodLabel ? ` via ${invoice.paymentMethodLabel}` : ''}`
  }
  if (invoice.status === 'partial' && initialPaidAt) {
    return invoice.order.deliveredAt
      ? `Awal diterima ${day(initialPaidAt)}. Pembayaran Akhir ${formatRupiah(finalAmount)} membuka file hasil.`
      : `Awal diterima ${day(initialPaidAt)}. Pembayaran Akhir dibuka setelah hasil dikirim.`
  }
  if (invoice.status === 'void') return 'Pesanan dibatalkan'
  return installment
    ? `Pembayaran Awal ${formatRupiah(initialAmount)}, sisanya setelah hasil dikirim`
    : `Ditagihkan ${day(invoice.createdAt)}`
}

function InvoiceRow({ invoice }: { invoice: Invoice }) {
  const [downloading, setDownloading] = useState(false)
  const { nextStage, amountDue } = invoice.payment
  // Pembayaran Akhir baru bisa setelah hasil pengerjaan dikirim
  const payable =
    !!nextStage && (nextStage !== 'final' || !!invoice.order.deliveredAt)
  const hasReceipt = invoice.status === 'partial' || invoice.status === 'paid'
  // pembayaran yang masuk di tab lain atau lewat notifikasi langsung terlihat di sini
  usePaymentWatcher(invoice.id, invoice.status, !!nextStage)

  async function receipt() {
    setDownloading(true)
    try {
      await downloadReceipt(invoice)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Kwitansi belum bisa diunduh.'))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <li className='flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5'>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <Link
            to='/my-services/$orderId'
            params={{ orderId: invoice.order.id }}
            className='truncate font-medium hover:underline'
          >
            {invoice.order.serviceName}
          </Link>
          <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground'>
            {invoice.code}
          </span>
        </div>
        <p className='mt-0.5 text-xs text-muted-foreground'>
          {stageNote(invoice)}
        </p>
      </div>
      <div className='flex items-center gap-3'>
        <div className='text-end'>
          <p
            className={cn(
              'text-sm font-semibold tabular-nums',
              invoice.status === 'void' && 'text-muted-foreground line-through'
            )}
          >
            {formatRupiah(invoice.amount)}
          </p>
          {payable && amountDue !== invoice.amount && (
            <p className='text-xs text-muted-foreground tabular-nums'>
              Dibayar sekarang {formatRupiah(amountDue)}
            </p>
          )}
        </div>
        <span className='hidden w-24 justify-end sm:flex'>
          <InvoiceStatusBadge status={invoice.status} />
        </span>
        <div className='flex items-center justify-end gap-2 sm:w-40'>
          {hasReceipt &&
            (payable ? (
              <Button
                size='icon'
                variant='outline'
                title='Unduh kwitansi'
                className='size-8 shrink-0'
                loading={downloading}
                onClick={receipt}
              >
                <HugeiconsIcon icon={Download01Icon} className='size-4' />
                <span className='sr-only'>Unduh kwitansi</span>
              </Button>
            ) : (
              <Button
                size='sm'
                variant='outline'
                loading={downloading}
                onClick={receipt}
              >
                <HugeiconsIcon icon={Download01Icon} className='size-4' />
                Kwitansi
              </Button>
            ))}
          {payable && (
            <PayButton size='sm' className='w-28' invoiceId={invoice.id}>
              {nextStage === 'initial'
                ? 'Bayar Awal'
                : nextStage === 'final'
                  ? 'Bayar Akhir'
                  : 'Bayar'}
            </PayButton>
          )}
        </div>
      </div>
    </li>
  )
}
