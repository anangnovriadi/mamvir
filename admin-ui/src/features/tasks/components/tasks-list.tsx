import { useEffect, useState } from 'react'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Cancel01Icon,
  CheckListIcon,
  MoreHorizontalIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { TASK_STATUSES, TASK_STATUS_LABELS } from '../data/labels'
import {
  type Task,
  type TaskSortField,
  type TaskStatus,
  useDeleteTask,
  useTasks,
  useTasksSummary,
  useUpdateTask,
} from '../data/tasks-api'

export type TasksListState = {
  page: number
  pageSize: number
  search: string
  status?: TaskStatus
  sortBy?: TaskSortField
  order?: SortOrder
}

type Props = TasksListState & {
  onChange: (next: Partial<TasksListState>) => void
  onEdit: (task: Task) => void
}

/** Tenggat: tanggal, dan penanda Terlambat atau Hari ini untuk tugas yang belum selesai. */
function DueDate({ task }: { task: Task }) {
  if (!task.dueDate)
    return <span className='text-xs text-muted-foreground'>Tanpa tenggat</span>
  const due = parseISO(task.dueDate)
  const days = differenceInCalendarDays(due, new Date())
  const open = task.status !== 'done'
  return (
    <div className='whitespace-nowrap'>
      <div className={cn(open && days < 0 && 'font-medium text-destructive')}>
        {format(due, 'd MMM yyyy', { locale: localeId })}
      </div>
      {open && days <= 1 && (
        <div
          className={cn(
            'text-xs',
            days < 0 ? 'text-destructive' : 'text-amber-600 dark:text-amber-400'
          )}
        >
          {days < 0
            ? `Terlambat ${-days} hari`
            : days === 0
              ? 'Hari ini'
              : 'Besok'}
        </div>
      )}
    </div>
  )
}

export function TasksList({
  page,
  pageSize,
  search,
  status,
  sortBy,
  order,
  onChange,
  onEdit,
}: Props) {
  const [keyword, setKeyword] = useState(search)
  const [deleting, setDeleting] = useState<Task | null>(null)
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const { data: summary } = useTasksSummary()

  // cari setelah berhenti mengetik, dan kembali ke halaman pertama
  useEffect(() => {
    const value = keyword.trim()
    if (value === search) return
    const timer = setTimeout(() => onChange({ search: value, page: 1 }), 400)
    return () => clearTimeout(timer)
  }, [keyword, search, onChange])

  const { data, isLoading, isError, isFetching, refetch } = useTasks({
    page,
    limit: pageSize,
    status,
    search,
    sortBy,
    order: sortBy ? order : undefined,
  })
  const sortProps = {
    sort: { sortBy, order },
    onSort: (field: TaskSortField, next: SortOrder) =>
      onChange({ sortBy: field, order: next, page: 1 }),
  }
  const tasks = data?.data ?? []
  const total = data?.meta.total ?? 0
  const filtered = Boolean(search || status)

  const tabs: { value?: TaskStatus; label: string; count?: number }[] = [
    {
      label: 'Semua',
      count: summary && summary.todo + summary.inProgress + summary.done,
    },
    { value: 'todo', label: TASK_STATUS_LABELS.todo, count: summary?.todo },
    {
      value: 'in_progress',
      label: TASK_STATUS_LABELS.in_progress,
      count: summary?.inProgress,
    },
    { value: 'done', label: TASK_STATUS_LABELS.done, count: summary?.done },
  ]

  async function setStatus(task: Task, next: TaskStatus) {
    try {
      await updateTask.mutateAsync({ id: task.id, status: next })
      if (next === 'done') toast.success('Tugas ditandai selesai.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengubah status tugas.'))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    try {
      await deleteTask.mutateAsync(deleting.id)
      toast.success('Tugas dihapus.')
      setDeleting(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menghapus tugas.'))
    }
  }

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      {/* filter status */}
      <div className='m-3 grid grid-cols-2 gap-1 rounded-md bg-muted p-1 sm:m-0 sm:flex sm:flex-wrap sm:rounded-none sm:border-b sm:bg-transparent sm:px-4 sm:py-3'>
        {tabs.map((tab) => {
          const active = status === tab.value
          return (
            <Button
              key={tab.label}
              variant='ghost'
              size='sm'
              aria-pressed={active}
              onClick={() => onChange({ status: tab.value, page: 1 })}
              className={cn(
                'gap-2 font-normal text-muted-foreground',
                active &&
                  'bg-background font-medium text-foreground shadow-xs hover:bg-background sm:bg-muted sm:shadow-none sm:hover:bg-muted'
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-medium tabular-nums',
                    active
                      ? 'bg-muted text-foreground sm:bg-background sm:shadow-xs'
                      : 'bg-background/70 text-muted-foreground sm:bg-muted'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </Button>
          )
        })}
      </div>

      <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3'>
        <div className='relative w-full sm:max-w-80'>
          <HugeiconsIcon
            icon={Search01Icon}
            className='pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            placeholder='Cari tugas, kode, atau nama'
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
            {`${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} dari ${total} tugas`}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className='divide-y'>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className='flex items-center gap-4 px-4 py-4'>
              <Skeleton className='size-4' />
              <div className='flex-1 space-y-2'>
                <Skeleton className='h-4 w-56' />
                <Skeleton className='h-3 w-32' />
              </div>
              <Skeleton className='h-8 w-36' />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
          <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={CheckListIcon} className='size-5' />
          </div>
          <p className='font-medium'>
            {isError
              ? 'Gagal memuat tugas'
              : filtered
                ? 'Tidak ada tugas yang cocok'
                : 'Belum ada tugas'}
          </p>
          <p className='max-w-sm text-sm text-muted-foreground'>
            {isError
              ? 'Periksa koneksi ke server, lalu coba lagi.'
              : filtered
                ? 'Ubah kata kunci atau filter status.'
                : 'Tugas dibuat otomatis saat pesanan selain Tutoring dan Asistensi dibayar.'}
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
        <div
          className={cn(
            'transition-opacity',
            isFetching && !isLoading && 'opacity-60'
          )}
        >
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead className='h-11 w-10 bg-muted/40 ps-4'>
                  <span className='sr-only'>Selesai</span>
                </TableHead>
                <SortableHead field='title' title='Tugas' {...sortProps} />
                <SortableHead
                  field='customer'
                  title='User'
                  className='hidden md:table-cell'
                  {...sortProps}
                />
                <SortableHead
                  field='dueDate'
                  title='Tenggat'
                  className='hidden sm:table-cell'
                  {...sortProps}
                />
                <SortableHead
                  field='status'
                  title='Status'
                  className='hidden sm:table-cell'
                  {...sortProps}
                />
                <TableHead className='h-11 w-12 bg-muted/40 pe-4'>
                  <span className='sr-only'>Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => {
                const done = task.status === 'done'
                const statusSelect = (className: string) => (
                  <Select
                    value={task.status}
                    onValueChange={(value) =>
                      setStatus(task, value as TaskStatus)
                    }
                  >
                    <SelectTrigger
                      className={cn('h-8 bg-background shadow-none', className)}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_STATUSES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {TASK_STATUS_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )
                return (
                  <TableRow key={task.id}>
                    <TableCell className='py-3 ps-4'>
                      <Checkbox
                        checked={done}
                        onCheckedChange={(checked) =>
                          setStatus(task, checked ? 'done' : 'todo')
                        }
                        aria-label={
                          done ? 'Tandai belum selesai' : 'Tandai selesai'
                        }
                      />
                    </TableCell>
                    <TableCell className='py-3'>
                      <div
                        className={cn(
                          'font-medium',
                          done && 'text-muted-foreground line-through'
                        )}
                      >
                        {task.title}
                      </div>
                      <div className='mt-1 flex items-center gap-2'>
                        <Link
                          to='/orders/$orderId'
                          params={{ orderId: task.order.id }}
                          className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground'
                        >
                          {task.order.code}
                        </Link>
                        <span className='truncate text-xs text-muted-foreground'>
                          {task.order.serviceName}
                        </span>
                      </div>
                      {/* HP: status di bawah judul, kolomnya disembunyikan */}
                      <div className='mt-2 sm:hidden'>
                        {statusSelect('w-44')}
                      </div>
                    </TableCell>
                    <TableCell className='hidden py-3 md:table-cell'>
                      {task.customer.name}
                    </TableCell>
                    <TableCell className='hidden py-3 sm:table-cell'>
                      <DueDate task={task} />
                    </TableCell>
                    <TableCell className='hidden py-3 sm:table-cell'>
                      {statusSelect('w-40')}
                    </TableCell>
                    <TableCell className='py-3 pe-4'>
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
                            <span className='sr-only'>Aksi {task.title}</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-44'>
                          <DropdownMenuItem onClick={() => onEdit(task)}>
                            Ubah
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              to='/orders/$orderId'
                              params={{ orderId: task.order.id }}
                            >
                              Lihat Pesanan
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant='destructive'
                            onClick={() => setDeleting(task)}
                          >
                            Hapus
                          </DropdownMenuItem>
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
        title='Hapus Tugas'
        desc={deleting ? `Tugas "${deleting.title}" akan dihapus.` : ''}
        confirmText='Hapus'
        destructive
        isLoading={deleteTask.isPending}
        handleConfirm={confirmDelete}
        className='sm:max-w-sm'
      />
    </div>
  )
}
