import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  Cancel01Icon,
  PackageIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PaginationBar } from '@/components/pagination-bar'
import { SortableHead, type SortOrder } from '@/components/sortable-head'
import { InvoiceStatusBadge } from '@/features/invoices/components/invoice-status-badge'
import {
  CATEGORY_LABELS,
  ORDER_STATUSES,
  STATUS_LABELS,
  formatRupiah,
} from '../data/labels'
import {
  type OrderSortField,
  type OrderStatus,
  useOrders,
} from '../data/orders-api'
import { StatusBadge } from './status-badge'

export type OrdersListState = {
  page: number
  pageSize: number
  search: string
  status?: OrderStatus
  sortBy?: OrderSortField
  order?: SortOrder
}

type Props = OrdersListState & {
  /** user: Layanan Saya, admin: semua pesanan. */
  mode: 'user' | 'admin'
  onChange: (next: Partial<OrdersListState>) => void
  onCreate?: () => void
}

export function OrdersList({
  mode,
  page,
  pageSize,
  search,
  status,
  sortBy,
  order,
  onChange,
  onCreate,
}: Props) {
  const [keyword, setKeyword] = useState(search)
  const navigate = useNavigate()
  const isAdmin = mode === 'admin'
  const detailPath = isAdmin ? '/orders/$orderId' : '/my-services/$orderId'

  // cari setelah berhenti mengetik, dan kembali ke halaman pertama
  useEffect(() => {
    const value = keyword.trim()
    if (value === search) return
    const timer = setTimeout(() => onChange({ search: value, page: 1 }), 400)
    return () => clearTimeout(timer)
  }, [keyword, search, onChange])

  const { data, isLoading, isError, isFetching, refetch } = useOrders({
    page,
    limit: pageSize,
    status,
    search,
    sortBy,
    order: sortBy ? order : undefined,
  })
  const sortProps = {
    sort: { sortBy, order },
    onSort: (field: OrderSortField, next: SortOrder) =>
      onChange({ sortBy: field, order: next, page: 1 }),
  }
  const orders = data?.data ?? []
  const total = data?.meta.total ?? 0
  const filtered = Boolean(search || status)

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3'>
        <div className='relative w-full sm:max-w-80'>
          <HugeiconsIcon
            icon={Search01Icon}
            className='pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            placeholder={
              isAdmin
                ? 'Cari kode, layanan, atau nama'
                : 'Cari kode atau layanan'
            }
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
              status: value === 'all' ? undefined : (value as OrderStatus),
              page: 1,
            })
          }
        >
          <SelectTrigger className='h-9 w-full bg-background shadow-none sm:w-48'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Semua status</SelectItem>
            {ORDER_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {STATUS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isFetching && !isLoading && (
          <Spinner className='size-4 text-muted-foreground' />
        )}
        {data && total > 0 && (
          <p className='ms-auto hidden text-sm text-muted-foreground sm:block'>
            {`${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} dari ${total} pesanan`}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className='divide-y'>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className='flex items-center gap-6 px-4 py-4'>
              <div className='flex-1 space-y-2'>
                <Skeleton className='h-4 w-48' />
                <Skeleton className='h-3 w-28' />
              </div>
              <Skeleton className='hidden h-4 w-32 md:block' />
              <Skeleton className='h-5 w-24' />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
          <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={PackageIcon} className='size-5' />
          </div>
          <p className='font-medium'>
            {isError
              ? 'Gagal memuat pesanan'
              : filtered
                ? 'Tidak ada pesanan yang cocok'
                : isAdmin
                  ? 'Belum ada pesanan'
                  : 'Anda belum memesan layanan'}
          </p>
          <p className='text-sm text-muted-foreground'>
            {isError
              ? 'Periksa koneksi ke server, lalu coba lagi.'
              : filtered
                ? 'Ubah kata kunci atau filter status.'
                : isAdmin
                  ? 'Pesanan dari user akan muncul di sini.'
                  : 'Pesan layanan untuk mulai diskusi dengan admin.'}
          </p>
          {isError ? (
            <Button
              variant='outline'
              size='sm'
              className='mt-1'
              onClick={() => refetch()}
            >
              Coba Lagi
            </Button>
          ) : (
            !filtered &&
            onCreate && (
              <Button size='sm' className='mt-1' onClick={onCreate}>
                Pesan Layanan
              </Button>
            )
          )}
        </div>
      ) : (
        <div
          className={cn(
            'transition-opacity',
            isFetching && !isLoading && 'opacity-60'
          )}
        >
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <SortableHead
                  field='service'
                  title='Layanan'
                  className='ps-4'
                  {...sortProps}
                />
                {isAdmin && (
                  <SortableHead
                    field='customer'
                    title='User'
                    className='hidden sm:table-cell'
                    {...sortProps}
                  />
                )}
                <SortableHead
                  field='createdAt'
                  title='Tanggal'
                  className='hidden md:table-cell'
                  {...sortProps}
                />
                <SortableHead
                  field='amount'
                  title='Pembayaran'
                  className='hidden lg:table-cell'
                  {...sortProps}
                />
                {/* status sudah bisa difilter, jadi tidak perlu diurutkan */}
                <TableHead className='hidden h-11 bg-muted/40 pe-4 font-medium sm:table-cell'>
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow
                  key={order.id}
                  onClick={() =>
                    navigate({ to: detailPath, params: { orderId: order.id } })
                  }
                  className='cursor-pointer'
                >
                  <TableCell className='py-3 ps-4'>
                    <Link
                      to={detailPath}
                      params={{ orderId: order.id }}
                      onClick={(event) => event.stopPropagation()}
                      className='font-medium hover:underline'
                    >
                      {order.service.name}
                    </Link>
                    <div className='mt-1 flex items-center gap-2'>
                      <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground'>
                        {order.code}
                      </span>
                      <span className='truncate text-xs text-muted-foreground'>
                        {CATEGORY_LABELS[order.service.category]}
                      </span>
                    </div>
                    {/* HP: status dan user di bawah layanan, kolomnya disembunyikan */}
                    <div className='mt-2 flex min-w-0 items-center gap-2 sm:hidden'>
                      <StatusBadge status={order.status} />
                      {isAdmin && (
                        <span className='truncate text-xs text-muted-foreground'>
                          {order.customer.name}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  {isAdmin && (
                    <TableCell className='hidden py-3 sm:table-cell'>
                      <div className='font-medium'>{order.customer.name}</div>
                      <div className='text-xs text-muted-foreground'>
                        {order.customer.email}
                      </div>
                    </TableCell>
                  )}
                  <TableCell className='hidden py-3 whitespace-nowrap text-muted-foreground md:table-cell'>
                    {format(new Date(order.createdAt), 'd MMM yyyy', {
                      locale: localeId,
                    })}
                  </TableCell>
                  <TableCell className='hidden py-3 lg:table-cell'>
                    {order.invoice ? (
                      <div className='flex items-center gap-2'>
                        <InvoiceStatusBadge status={order.invoice.status} />
                        <span className='text-xs text-muted-foreground tabular-nums'>
                          {formatRupiah(order.invoice.amount)}
                        </span>
                      </div>
                    ) : (
                      <span className='text-xs text-muted-foreground'>
                        Belum ada tagihan
                      </span>
                    )}
                  </TableCell>
                  <TableCell className='hidden py-3 pe-4 sm:table-cell'>
                    <StatusBadge status={order.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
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
    </div>
  )
}
