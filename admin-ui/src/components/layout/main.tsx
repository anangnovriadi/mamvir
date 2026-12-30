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

        // tata letak setinggi satu layar hanya di layar besar; di HP halaman digulir biasa
        fixed && 'lg:flex lg:min-h-0 lg:grow lg:flex-col lg:overflow-hidden',

        className
      )}
      {...props}
    />
  )
}
