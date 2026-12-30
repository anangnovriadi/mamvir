import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const DAY_MS = 24 * 60 * 60 * 1000

/** Sisa hari sebelum isi file dihapus otomatis, dibulatkan ke atas. */
function daysLeft(expiresAt: string, now = Date.now()) {
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / DAY_MS))
}

function expiryLabel(expiresAt: string, now = Date.now()) {
  const days = daysLeft(expiresAt, now)
  if (days === 0) return 'Dihapus hari ini'
  if (days === 1) return 'Dihapus besok'
  return `Dihapus dalam ${days} hari`
}

/** Hitung mundur masa simpan file; tanggal pastinya di tooltip. */
export function ExpiryCountdown({
  expiresAt,
  className,
}: {
  expiresAt: string
  className?: string
}) {
  const soon = daysLeft(expiresAt) <= 3
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'cursor-default',
            soon && 'font-medium text-amber-600 dark:text-amber-500',
            className
          )}
        >
          {expiryLabel(expiresAt)}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        Dihapus otomatis pada{' '}
        {format(new Date(expiresAt), 'd MMMM yyyy', { locale: localeId })}
      </TooltipContent>
    </Tooltip>
  )
}
