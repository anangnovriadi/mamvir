import { useEffect, useState } from 'react'
import { format, formatDistanceToNowStrict } from 'date-fns'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Cancel01Icon,
  Search01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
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
import { DataTableColumnHeader } from '@/components/data-table'
import {
  type RegisteredUser,
  type SortOrder,
  type UserSortField,
  useRegisteredUsers,
} from '../data/registered-users'
import { UsersPagination } from './users-pagination'

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

const columns: ColumnDef<RegisteredUser>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Nama' className='-ms-3' />
    ),
    cell: ({ row }) => (
      <div className='flex items-center gap-3'>
        <Avatar className='size-8'>
          <AvatarFallback className='text-xs font-medium text-muted-foreground'>
            {initials(row.original.name)}
          </AvatarFallback>
        </Avatar>
        <div className='min-w-0'>
          <div className='font-medium'>{row.original.name}</div>
          {/* HP: email di bawah nama, kolom Email disembunyikan */}
          <div className='truncate text-xs text-muted-foreground sm:hidden'>
            {row.original.email}
          </div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: 'email',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Email' className='-ms-3' />
    ),
    cell: ({ row }) => (
      <span className='text-muted-foreground'>{row.original.email}</span>
    ),
    meta: { className: 'hidden sm:table-cell' },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title='Tanggal Daftar'
        className='-ms-3'
      />
    ),
    cell: ({ row }) =>
      format(new Date(row.original.createdAt), 'd MMM yyyy, HH:mm', {
        locale: localeId,
      }),
    meta: { className: 'hidden w-48 whitespace-nowrap md:table-cell' },
  },
  {
    // urutannya sama dengan Tanggal Daftar, jadi tidak perlu tombol sort sendiri
    id: 'registeredAgo',
    header: 'Terdaftar',
    enableSorting: false,
    cell: ({ row }) => (
      <span className='text-muted-foreground'>
        {formatDistanceToNowStrict(new Date(row.original.createdAt), {
          addSuffix: true,
          locale: localeId,
        })}
      </span>
    ),
    meta: { className: 'hidden w-44 whitespace-nowrap sm:table-cell' },
  },
]

export type UsersTableState = {
  page: number
  pageSize: number
  search: string
  sortBy: UserSortField
  order: SortOrder
}

type RegisteredUsersTableProps = UsersTableState & {
  onChange: (next: Partial<UsersTableState>) => void
}

export function RegisteredUsersTable({
  page,
  pageSize,
  search,
  sortBy,
  order,
  onChange,
}: RegisteredUsersTableProps) {
  const [keyword, setKeyword] = useState(search)

  // cari setelah berhenti mengetik, dan kembali ke halaman pertama
  useEffect(() => {
    const value = keyword.trim()
    if (value === search) return
    const timer = setTimeout(() => onChange({ search: value, page: 1 }), 400)
    return () => clearTimeout(timer)
  }, [keyword, search, onChange])

  const { data, isLoading, isError, isFetching, refetch } = useRegisteredUsers({
    page,
    limit: pageSize,
    search,
    sortBy,
    order,
  })

  const pagination: PaginationState = { pageIndex: page - 1, pageSize }
  const sorting: SortingState = [{ id: sortBy, desc: order === 'desc' }]

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    state: { pagination, sorting },
    manualPagination: true,
    manualSorting: true,
    // selalu ada satu urutan aktif: klik bergantian naik dan turun
    enableSortingRemoval: false,
    enableHiding: false,
    pageCount: Math.max(1, data?.meta.totalPages ?? 1),
    onPaginationChange: (updater) => {
      const next = typeof updater === 'function' ? updater(pagination) : updater
      onChange({
        page: next.pageSize !== pageSize ? 1 : next.pageIndex + 1,
        pageSize: next.pageSize,
      })
    },
    onSortingChange: (updater) => {
      const [next] = typeof updater === 'function' ? updater(sorting) : updater
      onChange({
        sortBy: (next?.id as UserSortField) ?? 'createdAt',
        order: next ? (next.desc ? 'desc' : 'asc') : 'desc',
        page: 1,
      })
    },
    getCoreRowModel: getCoreRowModel(),
  })

  const total = data?.meta.total ?? 0
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      {/* toolbar pencarian menyatu dengan kartu tabel */}
      <div className='flex items-center gap-3 border-b px-4 py-3'>
        <div className='relative w-full sm:max-w-80'>
          <HugeiconsIcon
            icon={Search01Icon}
            className='pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            placeholder='Cari nama atau email'
            aria-label='Cari pengguna'
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setKeyword('')}
            className='h-9 bg-background ps-9 pe-9 shadow-none [&::-webkit-search-cancel-button]:hidden'
          />
          {keyword && (
            <button
              type='button'
              onClick={() => setKeyword('')}
              className='absolute inset-e-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
            >
              <HugeiconsIcon icon={Cancel01Icon} className='size-3.5' />
              <span className='sr-only'>Hapus pencarian</span>
            </button>
          )}
        </div>
        {isFetching && !isLoading && (
          <Spinner className='size-4 text-muted-foreground' />
        )}
        {/* ringkasan jumlah, disembunyikan di layar kecil */}
        {data && (
          <p className='ms-auto hidden text-sm whitespace-nowrap text-muted-foreground sm:block'>
            {total === 0
              ? '0 pengguna'
              : `${from}-${to} dari ${total} pengguna`}
          </p>
        )}
      </div>

      <div
        className={cn(
          'transition-opacity',
          isFetching && !isLoading && 'opacity-60'
        )}
      >
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className='hover:bg-transparent'>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      'h-11 bg-muted/40 ps-4',
                      header.column.columnDef.meta?.className
                    )}
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell className='ps-4'>
                    <div className='flex items-center gap-3'>
                      <Skeleton className='size-8 rounded-full' />
                      <Skeleton className='h-4 w-32' />
                    </div>
                  </TableCell>
                  <TableCell className='ps-4'>
                    <Skeleton className='h-4 w-40' />
                  </TableCell>
                  <TableCell className='ps-4'>
                    <Skeleton className='h-4 w-28' />
                  </TableCell>
                  <TableCell className='ps-4'>
                    <Skeleton className='h-4 w-24' />
                  </TableCell>
                </TableRow>
              ))
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        'py-3 ps-4',
                        cell.column.columnDef.meta?.className
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className='hover:bg-transparent'>
                <TableCell colSpan={columns.length} className='h-48'>
                  <div className='flex flex-col items-center justify-center gap-2 text-center'>
                    <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                      <HugeiconsIcon icon={UserGroupIcon} className='size-5' />
                    </div>
                    <p className='font-medium'>
                      {isError
                        ? 'Gagal memuat data pengguna'
                        : search
                          ? 'Tidak ada pengguna yang cocok'
                          : 'Belum ada pengguna'}
                    </p>
                    <p className='text-sm text-muted-foreground'>
                      {isError
                        ? 'Periksa koneksi ke server, lalu coba lagi.'
                        : search
                          ? `Tidak ditemukan hasil untuk "${search}".`
                          : 'Pengguna yang mendaftar akan muncul di sini.'}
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
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {total > 0 && <UsersPagination table={table} />}
    </div>
  )
}
