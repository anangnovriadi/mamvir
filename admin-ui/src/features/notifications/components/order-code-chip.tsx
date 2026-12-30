import { cn } from '@/lib/utils'

/** Kode pesanan kecil, sama dengan chip kode di daftar pesanan. */
export function OrderCodeChip({
  code,
  className,
}: {
  code: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground',
        className
      )}
    >
      {code}
    </span>
  )
}
