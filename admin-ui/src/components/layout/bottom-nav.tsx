import { useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { Menu01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { useAuthStore } from '@/stores/auth-store'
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
    <span className='absolute -top-1.5 left-1/2 ms-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-primary-foreground tabular-nums ring-2 ring-sidebar'>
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
    // menu aktif: ikon dan label bersama di atas satu latar
    <span
      className={cn(
        'flex w-full max-w-18 flex-col items-center gap-1 rounded-lg py-2 transition-colors',
        // warna aktif sama dengan sidebar desktop
        active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'group-hover:bg-sidebar-accent/60'
      )}
    >
      <span className='relative'>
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
          active ? 'font-semibold' : 'font-medium'
        )}
      >
        {label}
      </span>
    </span>
  )
}

/** Menu utama di tengah: tombol bulat yang menonjol di atas garis menu. */
function FeaturedTab({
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
    // susunan sama dengan Tab agar label sejajar; lingkaran menempel di dasar area ikon
    // sehingga menonjol ke atas garis menu
    <span className='flex w-full max-w-18 flex-col items-center gap-1 py-2'>
      <span className='relative h-5 w-full'>
        <span className='absolute bottom-0 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-sidebar transition-transform group-active:scale-95'>
          {icon && (
            <HugeiconsIcon icon={icon} className='size-5' strokeWidth={1.75} />
          )}
          {badge && <Badge>{badge}</Badge>}
        </span>
      </span>
      <span
        className={cn(
          'text-[11px] leading-none',
          active ? 'font-semibold text-foreground' : 'font-medium'
        )}
      >
        {label}
      </span>
    </span>
  )
}

const tabClass = (active: boolean) =>
  cn(
    'group flex min-w-0 flex-1 items-center justify-center text-muted-foreground transition-colors focus-visible:outline-none [&:focus-visible>span]:ring-2 [&:focus-visible>span]:ring-ring',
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
  const role = useAuthStore((state) => state.auth.user?.role)
  // user: Layanan, admin: Beranda; diletakkan di tengah, Lainnya ikut dihitung di ujung kanan
  const featured = items.find(
    (item) => role && item.bottomNavFeatured?.includes(role)
  )
  const main = items.filter((item) => item.bottomNav && item !== featured)
  if (featured) main.splice(Math.floor((main.length + 1) / 2), 0, featured)
  const more = items.filter((item) => !item.bottomNav)
  const moreActive = more.some((item) => isActive(pathname, String(item.url)))

  return (
    <>
      <nav
        aria-label='Menu utama'
        className='fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-8px_rgb(15_23_42/0.12)] md:hidden'
      >
        <div className='flex h-16 gap-1 px-2'>
          {main.map((item) => {
            const active = isActive(pathname, String(item.url))
            return (
              <Link
                key={item.title}
                to={item.url}
                aria-current={active ? 'page' : undefined}
                className={tabClass(active)}
              >
                {item === featured ? (
                  <FeaturedTab
                    icon={item.icon}
                    label={item.bottomNav!}
                    badge={item.badge}
                    active={active}
                  />
                ) : (
                  <Tab
                    icon={item.icon}
                    label={item.bottomNav!}
                    badge={item.badge}
                    active={active}
                  />
                )}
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
                      'flex h-12 items-center gap-3 rounded-sm px-3 text-sm transition-colors hover:bg-sidebar-accent',
                      active &&
                        'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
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
