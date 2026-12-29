import { SquareLock01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/** Penanda file hasil yang terbuka setelah Pembayaran Akhir diterima. */
export function LockedBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-sm border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300',
            className
          )}
        >
          <HugeiconsIcon icon={SquareLock01Icon} className='size-3.5' />
          Terkunci
        </span>
      </TooltipTrigger>
      <TooltipContent>Terbuka setelah Pembayaran Akhir diterima</TooltipContent>
    </Tooltip>
  )
}
