import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { Wordmark } from '@/assets/logo'

type ErrorScreenProps = {
  code: string
  icon: IconSvgElement
  title: string
  description: string
  actions: React.ReactNode
}

/**
 * Halaman error penuh satu layar (tanpa sidebar, header, dan breadcrumb).
 * fixed agar tetap menutup layout dashboard walau dirender di dalamnya.
 */
export function ErrorScreen({
  code,
  icon,
  title,
  description,
  actions,
}: ErrorScreenProps) {
  return (
    <div className='fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background'>
      <div className='px-6 py-5'>
        <Wordmark className='h-5' />
      </div>
      <div className='flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center'>
        <div className='flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground'>
          <HugeiconsIcon icon={icon} className='size-8' />
        </div>
        <span className='mt-5 rounded-sm border px-2 py-0.5 text-xs font-medium tracking-wide text-muted-foreground'>
          Error {code}
        </span>
        <h1 className='mt-3 text-2xl font-semibold tracking-tight'>{title}</h1>
        <p className='mt-2 max-w-md text-sm text-muted-foreground'>
          {description}
        </p>
        <div className='mt-6 flex flex-wrap justify-center gap-2'>
          {actions}
        </div>
      </div>
    </div>
  )
}
