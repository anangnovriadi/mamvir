import { cn } from '@/lib/utils'

type LogoSpinnerProps = {
  // sm fits inside dropdowns and small sections; lg matches the initial page loader
  size?: 'sm' | 'lg'
  className?: string
}

// ring + logo, the same spinner as the frontend loader
export function LogoSpinner({ size = 'lg', className }: LogoSpinnerProps) {
  return (
    <div
      className={cn(
        'page-spinner',
        size === 'sm' && 'page-spinner-sm',
        className
      )}
    >
      <img src='/images/favicon_mamvir.png' alt='' />
    </div>
  )
}

// full-area loader, identical to the initial page loader of frontend and admin
export function PageLoader({ className }: { className?: string }) {
  return (
    <div
      role='status'
      aria-label='Memuat halaman'
      className={cn('flex h-svh items-center justify-center', className)}
    >
      <LogoSpinner />
    </div>
  )
}
