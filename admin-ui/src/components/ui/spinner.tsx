import { cn } from '@/lib/utils'

// the one spinner used everywhere (buttons, dropdowns, sections)
export function Spinner({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    // decorative: the surrounding button or text already says what is loading
    <span aria-hidden className={cn('spinner size-4', className)} {...props} />
  )
}
