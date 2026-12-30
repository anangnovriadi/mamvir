import { Link, useRouterState } from '@tanstack/react-router'
import { Login01Icon, UserAdd01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Logo } from '@/assets/logo'
import { safeRedirect } from '@/lib/redirect'
import { cn } from '@/lib/utils'

type AuthLayoutProps = {
  title: string
  // keep the heading for screen readers but don't show it
  hideTitle?: boolean
  description?: React.ReactNode
  footer?: React.ReactNode
  // show the Masuk | Daftar switcher on sign-in and sign-up
  tab?: 'sign-in' | 'sign-up'
  children: React.ReactNode
}

// landing page (frontend); override per environment with VITE_FRONTEND_URL
const FRONTEND_URL = import.meta.env.VITE_FRONTEND_URL ?? 'https://mamvir.id'

const tabs = [
  { key: 'sign-in', to: '/login', label: 'Masuk', icon: Login01Icon },
  { key: 'sign-up', to: '/register', label: 'Daftar', icon: UserAdd01Icon },
] as const

export function AuthLayout({
  title,
  hideTitle,
  description,
  footer,
  tab,
  children,
}: AuthLayoutProps) {
  const redirect = useRouterState({
    select: (state) =>
      safeRedirect((state.location.search as { redirect?: string }).redirect),
  })
  return (
    <div className='flex min-h-svh items-center justify-center bg-content px-4 py-4 sm:py-6'>
      <div className='relative w-full max-w-[420px]'>
        <div className='overflow-hidden rounded-sm border auth-card bg-card'>
          <div className='p-5 sm:p-8'>
            <div className='flex flex-col items-center text-center'>
              <a
                href={FRONTEND_URL}
                aria-label='Ke halaman utama Mamvir'
                className='flex size-12 items-center justify-center rounded-full border bg-muted/60 transition-colors hover:bg-muted sm:size-14'
              >
                <Logo className='size-7 sm:size-8' />
              </a>
              <h1
                className={cn(
                  'mt-3 text-lg font-medium tracking-tight sm:mt-4',
                  hideTitle && 'sr-only'
                )}
              >
                {title}
              </h1>
              {description && (
                <p className='mt-1 text-sm text-muted-foreground'>
                  {description}
                </p>
              )}
            </div>

            {tab && (
              <div className='mt-5 grid grid-cols-2 gap-1 rounded-sm border bg-muted/70 p-[3px] sm:mt-6'>
                {tabs.map((t) => (
                  <Link
                    key={t.key}
                    to={t.to}
                    // pindah Masuk dan Daftar tetap membawa tujuan setelah login
                    search={redirect ? { redirect } : {}}
                    className={cn(
                      'flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-sm font-medium transition-all',
                      tab === t.key
                        ? 'bg-background text-foreground shadow-[0_1px_2px_rgb(15_23_42/0.08),0_0_0_1px_rgb(15_23_42/0.06)] dark:bg-input/60 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]'
                        : 'text-muted-foreground hover:bg-background/60 hover:text-foreground dark:hover:bg-input/30'
                    )}
                  >
                    <HugeiconsIcon icon={t.icon} className='size-[15px]' />
                    {t.label}
                  </Link>
                ))}
              </div>
            )}

            <div className='mt-5 sm:mt-6'>{children}</div>
          </div>
          {/* secondary link sits in a tinted strip at the bottom of the card */}
          {footer && (
            <div className='border-t bg-muted/50 px-6 py-4 text-center text-sm text-muted-foreground'>
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
