import { cn } from '@/lib/utils'

type Props = Omit<
  React.ComponentProps<'input'>,
  'value' | 'onChange' | 'type'
> & {
  /** Nominal dalam angka; 0 atau kosong tampil sebagai placeholder. */
  value: number | null
  onValueChange: (value: number | null) => void
}

/** Input nominal rupiah: label Rp terpisah di kiri, angka diberi titik ribuan. */
export function RupiahInput({
  value,
  onValueChange,
  className,
  ...props
}: Props) {
  return (
    <div
      className={cn(
        'flex h-9 w-full overflow-hidden rounded-sm border border-input bg-transparent shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30',
        className
      )}
    >
      <span className='flex items-center border-e bg-muted/50 px-3 text-sm font-medium text-muted-foreground'>
        Rp
      </span>
      <input
        inputMode='numeric'
        placeholder='0'
        {...props}
        value={value ? value.toLocaleString('id-ID') : ''}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '').slice(0, 10)
          onValueChange(digits ? Number(digits) : null)
        }}
        className='min-w-0 flex-1 bg-transparent px-3 text-base tabular-nums outline-none placeholder:text-muted-foreground md:text-sm'
      />
    </div>
  )
}
