import { useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { Menu01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { type NavLink } from './types'
import { useNavGroups } from './use-nav-groups'

/** Menu aktif: halaman itu sendiri atau halaman di bawahnya (mis. detail pesanan). */
function isActive(pathname: string, url: string) {
  if (url === '/') return pathname === '/'
  return pathname === url || pathname.startsWith(`${url}/`)
}

function Badge({ children }: { children: string }) {
  return (
    <span className='absolute -top-1 left-1/2 ms-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-primary-foreground tabular-nums ring-2 ring-sidebar'>
      {children}
    </span>
  )
}

function Tab({
  icon,
  label,
  badge,
  active,
}: {
  icon?: IconSvgElement
  label: string
  badge?: string
  active: boolean
}) {
  return (
    <>
      {/* menu aktif: ikon di atas latar berbentuk pil */}
      <span
        className={cn(
          'relative flex h-8 w-14 items-center justify-center rounded-full transition-colors',
          active
            ? 'bg-foreground/8 text-foreground'
            : 'group-hover:bg-foreground/5'
        )}
      >
        {icon && (
          <HugeiconsIcon
            icon={icon}
            className='size-5'
            strokeWidth={active ? 2 : 1.5}
          />
        )}
        {badge && <Badge>{badge}</Badge>}
      </span>
      <span
        className={cn(
          'text-[11px] leading-none',
          active ? 'font-semibold text-foreground' : 'font-medium'
        )}
      >
        {label}
      </span>
    </>
  )
}

const tabClass = (active: boolean) =>
  cn(
    'group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-muted-foreground transition-colors focus-visible:outline-none [&:focus-visible>span:first-child]:ring-2 [&:focus-visible>span:first-child]:ring-ring',
    active && 'text-foreground'
  )

/**
 * HP: menu utama di bawah layar seperti aplikasi. Menu yang ditandai bottomNav tampil langsung,
 * sisanya dibuka lewat Lainnya. Layar md ke atas tetap memakai sidebar.
 */
export function BottomNav() {
  const pathname = useLocation({ select: (location) => location.pathname })
  const [moreOpen, setMoreOpen] = useState(false)
  // menu bertingkat tidak dipakai di dashboard ini, jadi cukup tautan langsung
  const items = useNavGroups()
    .flatMap((group) => group.items)
    .filter((item): item is NavLink => !!item.url)
  const main = items.filter((item) => item.bottomNav)
  const more = items.filter((item) => !item.bottomNav)
  const moreActive = more.some((item) => isActive(pathname, String(item.url)))

  return (
    <>
      <nav
        aria-label='Menu utama'
        className='fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-8px_rgb(15_23_42/0.12)] md:hidden'
      >
        <div className='flex h-16 px-1'>
          {main.map((item) => {
            const active = isActive(pathname, String(item.url))
            return (
              <Link
                key={item.title}
                to={item.url}
                aria-current={active ? 'page' : undefined}
                className={tabClass(active)}
              >
                <Tab
                  icon={item.icon}
                  label={item.bottomNav!}
                  badge={item.badge}
                  active={active}
                />
              </Link>
            )
          })}
          {more.length > 0 && (
            <button
              type='button'
              onClick={() => setMoreOpen(true)}
              aria-haspopup='dialog'
              className={tabClass(moreActive)}
            >
              <Tab icon={Menu01Icon} label='Lainnya' active={moreActive} />
            </button>
          )}
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side='bottom'
          className='gap-0 rounded-t-lg pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden'
        >
          <SheetHeader className='pb-2'>
            <SheetTitle>Menu lainnya</SheetTitle>
            <SheetDescription className='sr-only'>
              Halaman lain di dashboard Mamvir
            </SheetDescription>
          </SheetHeader>
          <ul className='grid gap-1 px-2'>
            {more.map((item) => {
              const active = isActive(pathname, String(item.url))
              return (
                <li key={item.title}>
                  <Link
                    to={item.url}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-12 items-center gap-3 rounded-sm px-3 text-sm transition-colors hover:bg-muted',
                      active && 'bg-muted font-semibold'
                    )}
                  >
                    {item.icon && (
                      <HugeiconsIcon
                        icon={item.icon}
                        className='size-5 text-muted-foreground'
                      />
                    )}
                    <span className='flex-1'>{item.title}</span>
                    {item.badge && (
                      <span className='rounded-full bg-primary px-1.5 text-[11px] leading-5 font-semibold text-primary-foreground tabular-nums'>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  )
}
