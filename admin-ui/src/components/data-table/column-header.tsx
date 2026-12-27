import { type Column } from '@tanstack/react-table'
import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  UnfoldMoreIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

type DataTableColumnHeaderProps<TData, TValue> =
  React.HTMLAttributes<HTMLDivElement> & {
    column: Column<TData, TValue>
    title: string
  }

/** Judul kolom; klik langsung mengurutkan (naik, turun, bergantian), tanpa menu. */
export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>
  }

  const sorted = column.getIsSorted()

  return (
    <div className={cn('flex items-center', className)}>
      <Button
        variant='ghost'
        size='sm'
        className='h-8'
        onClick={column.getToggleSortingHandler()}
        aria-label={`Urutkan ${title}`}
      >
        <span>{title}</span>
        <HugeiconsIcon
          icon={
            sorted === 'desc'
              ? ArrowDown02Icon
              : sorted === 'asc'
                ? ArrowUp02Icon
                : UnfoldMoreIcon
          }
          className={cn('ms-1 size-4', !sorted && 'text-muted-foreground/70')}
        />
      </Button>
    </div>
  )
}
