import { FileRemoveIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/** Penanda file yang isinya sudah dihapus otomatis setelah masa simpan berakhir. */
export function DeletedBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-sm border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground',
            className
          )}
        >
          <HugeiconsIcon icon={FileRemoveIcon} className='size-3.5' />
          Dihapus
        </span>
      </TooltipTrigger>
      <TooltipContent>
        Dihapus otomatis setelah masa simpan berakhir
      </TooltipContent>
    </Tooltip>
  )
}
