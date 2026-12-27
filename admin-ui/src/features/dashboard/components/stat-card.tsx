import {
  ArrowDownRight01Icon,
  ArrowUpRight01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'

const tones = {
  blue: 'bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/20',
  violet:
    'bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-500/20',
  amber:
    'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
  emerald:
    'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
}

type StatCardProps = {
  title: string
  value: string
  icon: IconSvgElement
  tone?: keyof typeof tones
  /** Perubahan (mis. 20%); tanpa ini hanya keterangan yang tampil. */
  change?: string
  caption: string
  trend?: 'up' | 'down'
  // a falling number can still be good news (e.g. bounce rate)
  positive?: boolean
}

export function StatCard({
  title,
  value,
  icon,
  tone = 'blue',
  change,
  caption,
  trend = 'up',
  positive = trend === 'up',
}: StatCardProps) {
  return (
    <Card className='gap-0 p-0'>
      <div className='flex items-start justify-between gap-3 p-5'>
        <div className='min-w-0'>
          <p className='truncate text-sm font-medium text-muted-foreground'>
            {title}
          </p>
          <div className='mt-3 text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums'>
            {value}
          </div>
        </div>
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-sm ring-1 ring-inset',
            tones[tone]
          )}
        >
          <HugeiconsIcon icon={icon} className='size-[18px]' />
        </div>
      </div>
      <div className='flex items-center gap-1.5 border-t px-5 py-3 text-xs'>
        {change && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 font-medium',
              positive
                ? 'bg-success/10 text-success'
                : 'bg-destructive/10 text-destructive'
            )}
          >
            {change}
            <HugeiconsIcon
              icon={trend === 'up' ? ArrowUpRight01Icon : ArrowDownRight01Icon}
              className='size-3.5'
              strokeWidth={2}
            />
          </span>
        )}
        <span className='text-muted-foreground'>{caption}</span>
      </div>
    </Card>
  )
}
