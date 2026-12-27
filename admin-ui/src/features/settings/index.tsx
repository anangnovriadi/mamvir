import { Outlet, useLocation } from '@tanstack/react-router'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'

// judul breadcrumb untuk tiap sub halaman pengaturan
const TITLES: Record<string, string> = {
  '/settings': 'Profil',
  '/settings/account': 'Akun',
  '/settings/appearance': 'Tampilan',
  '/settings/notifications': 'Notifikasi',
  '/settings/display': 'Tampilan Layar',
}

export function Settings() {
  const pathname = useLocation({
    select: (location) => location.pathname.replace(/\/$/, ''),
  })

  return (
    <>
      {/* ===== Top Heading ===== */}
      <Header />
      <PageHeader
        title={TITLES[pathname] ?? 'Pengaturan'}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Pengaturan' }]}
      />

      <Main fixed>
        <div className='-m-1 flex w-[calc(100%+0.5rem)] flex-1 overflow-y-hidden p-1'>
          <Outlet />
        </div>
      </Main>
    </>
  )
}
