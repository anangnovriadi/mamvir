import { cn } from '@/lib/utils'

type MainProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

/** Isi halaman, selebar area konten di semua ukuran layar (sejajar dengan PageHeader). */
export function Main({ fixed, className, ...props }: MainProps) {
  return (
    <main
      data-layout={fixed ? 'fixed' : 'auto'}
      className={cn(
        'w-full px-4 py-6',

        // If layout is fixed, make the main container flex and grow
        fixed && 'flex min-h-0 grow flex-col overflow-hidden',

        className
      )}
      {...props}
    />
  )
}
