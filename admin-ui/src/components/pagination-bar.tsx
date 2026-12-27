import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn, getPageNumbers } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type PaginationBarProps = {
  /** Halaman aktif, mulai dari 1. */
  page: number
  pageCount: number
  pageSize: number
  pageSizes?: number[]
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

/** Pagination ringkas di dasar kartu, sejajar dengan isi kartu. */
export function PaginationBar({
  page,
  pageCount,
  pageSize,
  pageSizes = [10, 20, 30, 50],
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3'>
      <div className='flex items-center gap-2 text-sm text-muted-foreground'>
        <span className='hidden sm:inline'>Baris per halaman</span>
        <Select
          value={`${pageSize}`}
          onValueChange={(value) => onPageSizeChange(Number(value))}
        >
          <SelectTrigger className='h-8 w-17 bg-background shadow-none'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent side='top'>
            {pageSizes.map((size) => (
              <SelectItem key={size} value={`${size}`}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className='flex items-center gap-3'>
        <span className='hidden text-sm text-muted-foreground sm:inline'>
          Halaman {page} dari {pageCount}
        </span>
        <div className='flex items-center gap-1'>
          <Button
            variant='ghost'
            className='size-8 p-0 text-muted-foreground'
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className='size-4' />
            <span className='sr-only'>Halaman sebelumnya</span>
          </Button>
          {getPageNumbers(page, pageCount).map((number, index) =>
            number === '...' ? (
              <span
                key={`gap-${index}`}
                className='px-1 text-sm text-muted-foreground'
              >
                ...
              </span>
            ) : (
              <Button
                key={number}
                variant='ghost'
                aria-current={number === page ? 'page' : undefined}
                className={cn(
                  'h-8 min-w-8 px-2 font-normal text-muted-foreground',
                  number === page &&
                    'border bg-background font-medium text-foreground shadow-xs hover:bg-background'
                )}
                onClick={() => onPageChange(number as number)}
              >
                {number}
              </Button>
            )
          )}
          <Button
            variant='ghost'
            className='size-8 p-0 text-muted-foreground'
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} className='size-4' />
            <span className='sr-only'>Halaman berikutnya</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
