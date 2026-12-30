import { Outlet } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { SearchProvider } from '@/context/search-provider'
import { useSessionExpiry } from '@/hooks/use-session-expiry'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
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
            'lg:has-data-[layout=fixed]:h-svh'
          )}
        >
          <div className='flex min-h-0 flex-1 flex-col'>
            {children ?? <Outlet />}
          </div>
          <Footer />
        </SidebarInset>
      </SidebarProvider>
    </SearchProvider>
  )
}
