import { addMonths, format } from 'date-fns'
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { currentMonth, monthDate } from '../data/labels'

type Props = { month: string; onChange: (month: string) => void }

const arrowClass =
  'flex h-full w-8 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:text-muted-foreground/35'

/** Pilih bulan laporan; bulan setelah bulan ini belum bisa dipilih. */
export function MonthSwitcher({ month, onChange }: Props) {
  const shift = (delta: number) =>
    onChange(format(addMonths(monthDate(month), delta), 'yyyy-MM'))
  const isCurrent = month === currentMonth()

  return (
    <div className='flex min-w-0 flex-1 items-center gap-2 sm:flex-none'>
      {/* kembali ke bulan berjalan, hanya muncul saat melihat bulan lain */}
      {!isCurrent && (
        <button
          type='button'
          onClick={() => onChange(currentMonth())}
          className='flex h-8 items-center rounded-sm border bg-background px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
        >
          Bulan ini
        </button>
      )}
      <div className='flex h-8 min-w-0 flex-1 items-stretch overflow-hidden rounded-sm border bg-background sm:flex-none'>
        <button
          type='button'
          className={cn(arrowClass, 'border-e')}
          onClick={() => shift(-1)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className='size-4' />
          <span className='sr-only'>Bulan sebelumnya</span>
        </button>
        <span className='flex flex-1 items-center justify-center px-3 text-sm font-medium whitespace-nowrap tabular-nums'>
          {format(monthDate(month), 'MMMM yyyy', { locale: localeId })}
        </span>
        <button
          type='button'
          className={cn(arrowClass, 'border-s')}
          disabled={isCurrent}
          onClick={() => shift(1)}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} className='size-4' />
          <span className='sr-only'>Bulan berikutnya</span>
        </button>
      </div>
    </div>
  )
}
