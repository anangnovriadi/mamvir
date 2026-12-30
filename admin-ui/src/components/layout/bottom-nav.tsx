import { useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { MoreHorizontalCircle01Icon } from '@hugeicons/core-free-icons'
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
    <span className='absolute -top-1.5 left-1/2 ms-2 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-primary-foreground tabular-nums'>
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
      <span className='relative'>
        {icon && <HugeiconsIcon icon={icon} className='size-5.5' />}
        {badge && <Badge>{badge}</Badge>}
      </span>
      <span
        className={cn('text-[11px] leading-none', active && 'font-semibold')}
      >
        {label}
      </span>
    </>
  )
}

const tabClass = (active: boolean) =>
  cn(
    'flex flex-1 flex-col items-center justify-center gap-1 transition-colors',
    active ? 'text-foreground' : 'text-muted-foreground'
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
        className='fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden'
      >
        <div className='flex h-16'>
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
              <Tab
                icon={MoreHorizontalCircle01Icon}
                label='Lainnya'
                active={moreActive}
              />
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
