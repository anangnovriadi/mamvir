import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Cancel01Icon,
  Invoice01Icon,
  MoreHorizontalIcon,
  Search01Icon,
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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PaginationBar } from '@/components/pagination-bar'
import { formatRupiah } from '@/features/orders/data/labels'
import {
  type Invoice,
  type InvoiceStatus,
  useInvoices,
  useUpdateInvoice,
} from '../data/invoices-api'
import { INVOICE_STATUSES, INVOICE_STATUS_LABELS } from '../data/labels'
import { AmountDialog } from './amount-dialog'
import { InvoiceStatusBadge } from './invoice-status-badge'

export type InvoicesListState = {
  page: number
  pageSize: number
  search: string
  status?: InvoiceStatus
}

type Props = InvoicesListState & {
  onChange: (next: Partial<InvoicesListState>) => void
}

export function InvoicesList({
  page,
  pageSize,
  search,
  status,
  onChange,
}: Props) {
  const [keyword, setKeyword] = useState(search)
  const [confirming, setConfirming] = useState<{
    invoice: Invoice
    status: 'paid' | 'unpaid'
  } | null>(null)
  const [editing, setEditing] = useState<Invoice | null>(null)
  const update = useUpdateInvoice()

  // cari setelah berhenti mengetik, dan kembali ke halaman pertama
  useEffect(() => {
    const value = keyword.trim()
    if (value === search) return
    const timer = setTimeout(() => onChange({ search: value, page: 1 }), 400)
    return () => clearTimeout(timer)
  }, [keyword, search, onChange])

  const { data, isLoading, isError, isFetching, refetch } = useInvoices({
    page,
    limit: pageSize,
    status,
    search,
  })
  const invoices = data?.data ?? []
  const total = data?.meta.total ?? 0
  const filtered = Boolean(search || status)

  async function changeStatus() {
    if (!confirming) return
    const { invoice, status: next } = confirming
    try {
      await update.mutateAsync({ id: invoice.id, status: next })
      toast.success(
        next === 'paid'
          ? `${invoice.code} ditandai lunas.`
          : `${invoice.code} ditandai belum bayar.`
      )
      setConfirming(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengubah status tagihan.'))
    }
  }

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3'>
        <div className='relative w-full sm:max-w-72'>
          <HugeiconsIcon
            icon={Search01Icon}
            className='pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            placeholder='Cari kode, nama, atau email'
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setKeyword('')}
            className='h-9 bg-background ps-9 pe-9 shadow-none [&::-webkit-search-cancel-button]:hidden'
          />
          {keyword && (
            <button
              type='button'
              onClick={() => setKeyword('')}
              className='absolute inset-e-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground'
            >
              <HugeiconsIcon icon={Cancel01Icon} className='size-3.5' />
              <span className='sr-only'>Hapus pencarian</span>
            </button>
          )}
        </div>
        <Select
          value={status ?? 'all'}
          onValueChange={(value) =>
            onChange({
              status: value === 'all' ? undefined : (value as InvoiceStatus),
              page: 1,
            })
          }
        >
          <SelectTrigger className='h-9 w-full bg-background shadow-none sm:w-44'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Semua status</SelectItem>
            {INVOICE_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {INVOICE_STATUS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isFetching && !isLoading && (
          <Spinner className='size-4 text-muted-foreground' />
        )}
        {data && total > 0 && (
          <p className='ms-auto hidden text-sm text-muted-foreground sm:block'>
            {`${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} dari ${total} tagihan`}
          </p>
        )}
      </div>

      {isLoading ? (
        <ul className='divide-y'>
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className='flex items-center gap-4 px-4 py-4'>
              <Skeleton className='size-10 rounded-full' />
              <div className='flex-1 space-y-2'>
                <Skeleton className='h-4 w-40' />
                <Skeleton className='h-3 w-56' />
              </div>
              <Skeleton className='h-5 w-24' />
            </li>
          ))}
        </ul>
      ) : invoices.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
          <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={Invoice01Icon} className='size-5' />
          </div>
          <p className='font-medium'>
            {isError
              ? 'Gagal memuat tagihan'
              : filtered
                ? 'Tidak ada tagihan yang cocok'
                : 'Belum ada tagihan'}
          </p>
          <p className='text-sm text-muted-foreground'>
            {isError
              ? 'Periksa koneksi ke server, lalu coba lagi.'
              : filtered
                ? 'Ubah kata kunci atau filter status.'
                : 'Tagihan dibuat otomatis saat user memesan layanan.'}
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
        <ul
          className={cn(
            'divide-y transition-opacity',
            isFetching && !isLoading && 'opacity-60'
          )}
        >
          {invoices.map((invoice) => (
            <li key={invoice.id} className='flex items-center gap-4 px-4 py-4'>
              <Avatar className='size-10'>
                <AvatarFallback className='text-sm font-medium text-muted-foreground'>
                  {invoice.customer.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('')}
                </AvatarFallback>
              </Avatar>
              <span className='grid min-w-0 flex-1 gap-0.5'>
                <span className='truncate text-sm font-medium'>
                  {invoice.customer.name}
                </span>
                <span className='truncate text-xs text-muted-foreground'>
                  {invoice.code} · {invoice.order.serviceName} ·{' '}
                  {invoice.status === 'paid' && invoice.paidAt
                    ? `Lunas ${format(new Date(invoice.paidAt), 'd MMM yyyy', { locale: localeId })}`
                    : `Dibuat ${format(new Date(invoice.createdAt), 'd MMM yyyy', { locale: localeId })}`}
                </span>
              </span>
              <span
                className={cn(
                  'text-sm font-medium whitespace-nowrap tabular-nums',
                  invoice.status === 'void' &&
                    'text-muted-foreground line-through'
                )}
              >
                {formatRupiah(invoice.amount)}
              </span>
              <span className='hidden w-24 justify-end sm:flex'>
                <InvoiceStatusBadge status={invoice.status} />
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon' className='size-8'>
                    <HugeiconsIcon
                      icon={MoreHorizontalIcon}
                      className='size-4'
                    />
                    <span className='sr-only'>Aksi {invoice.code}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-48'>
                  {invoice.status === 'unpaid' && (
                    <>
                      <DropdownMenuItem
                        onClick={() =>
                          setConfirming({ invoice, status: 'paid' })
                        }
                      >
                        Tandai Lunas
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditing(invoice)}>
                        Ubah Nominal
                      </DropdownMenuItem>
                    </>
                  )}
                  {invoice.status === 'paid' && (
                    <DropdownMenuItem
                      onClick={() =>
                        setConfirming({ invoice, status: 'unpaid' })
                      }
                    >
                      Tandai Belum Bayar
                    </DropdownMenuItem>
                  )}
                  {invoice.status !== 'void' && <DropdownMenuSeparator />}
                  <DropdownMenuItem asChild>
                    <Link
                      to='/orders/$orderId'
                      params={{ orderId: invoice.order.id }}
                    >
                      Lihat Pesanan
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {total > 0 && data && (
        <PaginationBar
          page={page}
          pageCount={Math.max(1, data.meta.totalPages)}
          pageSize={pageSize}
          onPageChange={(next) => onChange({ page: next })}
          onPageSizeChange={(size) => onChange({ pageSize: size, page: 1 })}
        />
      )}

      <ConfirmDialog
        open={!!confirming}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={
          confirming?.status === 'paid' ? 'Tandai Lunas' : 'Tandai Belum Bayar'
        }
        desc={
          confirming
            ? confirming.status === 'paid'
              ? `Pastikan pembayaran ${formatRupiah(confirming.invoice.amount)} dari ${confirming.invoice.customer.name} sudah diterima.`
              : `Status ${confirming.invoice.code} akan kembali menjadi belum bayar.`
            : ''
        }
        confirmText={
          confirming?.status === 'paid' ? 'Tandai Lunas' : 'Ya, Ubah'
        }
        isLoading={update.isPending}
        handleConfirm={changeStatus}
        className='sm:max-w-sm'
      />
      {editing && (
        <AmountDialog
          key={editing.id}
          invoice={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
