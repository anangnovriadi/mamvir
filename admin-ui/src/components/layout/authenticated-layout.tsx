import { Outlet } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { SearchProvider } from '@/context/search-provider'
import { useSessionExpiry } from '@/hooks/use-session-expiry'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { BottomNav } from '@/components/layout/bottom-nav'
import { Footer } from '@/components/layout/footer'
import { SkipToMain } from '@/components/skip-to-main'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  useSessionExpiry()
  return (
    <SearchProvider>
      <SidebarProvider defaultOpen={defaultOpen}>
        <SkipToMain />
        <AppSidebar />
        <SidebarInset
          className={cn(
            // Set content container, so we can use container queries
            '@container/content',

            // Subtle gray canvas behind the page content
            'bg-content',

            // tata letak setinggi satu layar (hanya layar besar, lihat <Main fixed>)
            'lg:has-data-[layout=fixed]:h-svh',

            // HP: ruang untuk menu bawah agar isi terakhir tidak tertutup
            'max-md:pb-[calc(4rem+env(safe-area-inset-bottom))]'
          )}
        >
          <div className='flex min-h-0 flex-1 flex-col'>
            {children ?? <Outlet />}
          </div>
          {/* HP: hak cipta disembunyikan, tempatnya dipakai menu bawah */}
          <Footer className='max-md:hidden' />
        </SidebarInset>
        {/* di luar SidebarInset: container query (@container) di sana membuat posisi fixed
            menempel ke area konten, bukan ke layar, di sebagian versi Safari iPhone */}
        <BottomNav />
      </SidebarProvider>
    </SearchProvider>
  )
}
