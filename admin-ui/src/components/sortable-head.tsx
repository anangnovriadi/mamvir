import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  UnfoldMoreIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import { TableHead } from '@/components/ui/table'

export type SortOrder = 'asc' | 'desc'

export type SortState<F extends string> = { sortBy?: F; order?: SortOrder }

type Props<F extends string> = {
  field: F
  title: string
  sort: SortState<F>
  onSort: (sortBy: F, order: SortOrder) => void
  align?: 'start' | 'end'
  className?: string
}

/** Judul kolom tabel; klik untuk mengurutkan naik, klik lagi untuk turun. */
export function SortableHead<F extends string>({
  field,
  title,
  sort,
  onSort,
  align = 'start',
  className,
}: Props<F>) {
  const active = sort.sortBy === field
  const order = active ? (sort.order ?? 'desc') : undefined

  return (
    <TableHead
      className={cn('h-11 bg-muted/40', className)}
      aria-sort={
        order === 'asc' ? 'ascending' : order === 'desc' ? 'descending' : 'none'
      }
    >
      <button
        type='button'
        onClick={() => onSort(field, order === 'asc' ? 'desc' : 'asc')}
        className={cn(
          '-mx-2 inline-flex h-8 items-center gap-1 rounded-sm px-2 font-medium transition-colors hover:bg-muted',
          align === 'end' && 'flex-row-reverse'
        )}
      >
        {title}
        <HugeiconsIcon
          icon={
            order === 'desc'
              ? ArrowDown02Icon
              : order === 'asc'
                ? ArrowUp02Icon
                : UnfoldMoreIcon
          }
          className={cn('size-3.5', !order && 'text-muted-foreground/60')}
        />
      </button>
    </TableHead>
  )
}
