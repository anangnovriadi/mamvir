import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Cancel01Icon,
  MoreHorizontalIcon,
  Search01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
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
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PaginationBar } from '@/components/pagination-bar'
import { SortableHead, type SortOrder } from '@/components/sortable-head'
import { formatRupiah } from '@/features/orders/data/labels'
import {
  type FinanceTransaction,
  type TransactionFilter,
  type TransactionSortField,
  useDeleteEntry,
  useTransactions,
} from '../data/finance-api'
import { CATEGORY_META } from '../data/labels'

export type TransactionsState = {
  page: number
  pageSize: number
  search: string
  type?: TransactionFilter
  sortBy?: TransactionSortField
  order?: SortOrder
}

type Props = TransactionsState & {
  month: string
  onChange: (next: Partial<TransactionsState>) => void
  onEdit: (entry: FinanceTransaction) => void
  onAdd: () => void
}

const TABS: { value?: TransactionFilter; label: string }[] = [
  { label: 'Semua' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'expense', label: 'Pengeluaran' },
]

export function TransactionsList({
  month,
  page,
  pageSize,
  search,
  type,
  sortBy,
  order,
  onChange,
  onEdit,
  onAdd,
}: Props) {
  const [keyword, setKeyword] = useState(search)
  const [deleting, setDeleting] = useState<FinanceTransaction | null>(null)
  const deleteEntry = useDeleteEntry()

  // cari setelah berhenti mengetik, dan kembali ke halaman pertama
  useEffect(() => {
    const value = keyword.trim()
    if (value === search) return
    const timer = setTimeout(() => onChange({ search: value, page: 1 }), 400)
    return () => clearTimeout(timer)
  }, [keyword, search, onChange])

  const { data, isLoading, isError, isFetching, refetch } = useTransactions({
    month,
    page,
    limit: pageSize,
    type,
    search,
    sortBy,
    order: sortBy ? order : undefined,
  })
  const sortProps = {
    sort: { sortBy, order },
    onSort: (field: TransactionSortField, next: SortOrder) =>
      onChange({ sortBy: field, order: next, page: 1 }),
  }
  const rows = data?.data ?? []
  const total = data?.meta.total ?? 0
  const filtered = Boolean(search || type)

  async function confirmDelete() {
    if (!deleting) return
    try {
      await deleteEntry.mutateAsync(deleting.id)
      toast.success('Pengeluaran dihapus.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menghapus transaksi.'))
    }
  }

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3'>
        <div>
          <h2 className='font-semibold'>Transaksi</h2>
          <p className='text-sm text-muted-foreground'>
            Omset pesanan tercatat otomatis saat tagihan lunas.
          </p>
        </div>
        <div className='flex flex-wrap gap-1'>
          {TABS.map((tab) => {
            const active = type === tab.value
            return (
              <Button
                key={tab.label}
                variant='ghost'
                size='sm'
                aria-pressed={active}
                onClick={() => onChange({ type: tab.value, page: 1 })}
                className={cn(
                  'font-normal text-muted-foreground',
                  active &&
                    'bg-muted font-medium text-foreground hover:bg-muted'
                )}
              >
                {tab.label}
              </Button>
            )
          })}
        </div>
      </div>

      <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3'>
        <div className='relative w-full sm:max-w-80'>
          <HugeiconsIcon
            icon={Search01Icon}
            className='pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            placeholder='Cari keterangan, kode, atau nama'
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
        {isFetching && !isLoading && (
          <Spinner className='size-4 text-muted-foreground' />
        )}
        {data && total > 0 && (
          <p className='ms-auto hidden text-sm text-muted-foreground sm:block'>
            {`${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} dari ${total} transaksi`}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className='divide-y'>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className='flex items-center gap-4 px-4 py-4'>
              <Skeleton className='size-9 rounded-sm' />
              <div className='flex-1 space-y-2'>
                <Skeleton className='h-4 w-48' />
                <Skeleton className='h-3 w-28' />
              </div>
              <Skeleton className='h-4 w-24' />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
          <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={Wallet01Icon} className='size-5' />
          </div>
          <p className='font-medium'>
            {isError
              ? 'Gagal memuat transaksi'
              : filtered
                ? 'Tidak ada transaksi yang cocok'
                : 'Belum ada transaksi bulan ini'}
          </p>
          <p className='text-sm text-muted-foreground'>
            {isError
              ? 'Periksa koneksi ke server, lalu coba lagi.'
              : filtered
                ? 'Ubah kata kunci atau filter.'
                : 'Tagihan lunas dan pengeluaran yang dicatat akan muncul di sini.'}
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
            !filtered && (
              <Button size='sm' className='mt-1' onClick={onAdd}>
                Catat Pengeluaran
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
                  field='description'
                  title='Keterangan'
                  className='w-full ps-4 md:w-auto'
                  {...sortProps}
                />
                <SortableHead
                  field='category'
                  title='Kategori'
                  className='hidden md:table-cell'
                  {...sortProps}
                />
                <SortableHead
                  field='date'
                  title='Tanggal'
                  className='hidden sm:table-cell'
                  {...sortProps}
                />
                <SortableHead
                  field='amount'
                  title='Nominal'
                  align='end'
                  className='text-end'
                  {...sortProps}
                />
                <TableHead className='h-11 w-12 bg-muted/40 pe-4' />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const meta = CATEGORY_META[row.category]
                const income = row.type === 'income'
                return (
                  <TableRow key={`${row.source}-${row.id}`}>
                    <TableCell className='w-full max-w-0 py-3 ps-4 md:w-auto md:max-w-none'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <span className='flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                          <HugeiconsIcon icon={meta.icon} className='size-4' />
                        </span>
                        <div className='min-w-0'>
                          <p className='truncate font-medium'>
                            {row.description}
                          </p>
                          <div className='mt-0.5 flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
                            {row.order ? (
                              <>
                                <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap'>
                                  {row.order.code}
                                </span>
                                <span className='truncate'>
                                  {row.order.customerName}
                                </span>
                              </>
                            ) : (
                              <span className='truncate'>
                                {row.notes ?? 'Dicatat manual'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className='hidden py-3 text-muted-foreground md:table-cell'>
                      {meta.label}
                    </TableCell>
                    <TableCell className='hidden py-3 whitespace-nowrap text-muted-foreground sm:table-cell'>
                      {format(parseISO(row.date), 'd MMM yyyy', {
                        locale: localeId,
                      })}
                    </TableCell>
                    <TableCell className='py-3 text-end whitespace-nowrap'>
                      <p
                        className={cn(
                          'font-medium tabular-nums',
                          income
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-foreground'
                        )}
                      >
                        {income ? '+' : '-'}
                        {formatRupiah(row.amount)}
                      </p>
                      {row.gatewayFee > 0 && (
                        <p className='mt-0.5 text-xs text-muted-foreground tabular-nums'>
                          biaya gateway {formatRupiah(row.gatewayFee)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className='py-3 pe-4 text-end'>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='size-8'
                          >
                            <HugeiconsIcon
                              icon={MoreHorizontalIcon}
                              className='size-4'
                            />
                            <span className='sr-only'>
                              Aksi {row.description}
                            </span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-44'>
                          {row.order ? (
                            <DropdownMenuItem asChild>
                              <Link
                                to='/orders/$orderId'
                                params={{ orderId: row.order.id }}
                              >
                                Lihat Pesanan
                              </Link>
                            </DropdownMenuItem>
                          ) : (
                            <>
                              <DropdownMenuItem onClick={() => onEdit(row)}>
                                Ubah
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant='destructive'
                                onClick={() => setDeleting(row)}
                              >
                                Hapus
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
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

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title='Hapus Pengeluaran'
        desc={deleting ? `"${deleting.description}" akan dihapus.` : ''}
        confirmText='Hapus'
        destructive
        isLoading={deleteEntry.isPending}
        handleConfirm={confirmDelete}
        className='sm:max-w-sm'
      />
    </div>
  )
}
