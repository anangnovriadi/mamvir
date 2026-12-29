import { Outlet } from '@tanstack/react-router'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'

/** Halaman Pengaturan akun (keamanan), sama untuk user dan admin. Profil punya halaman sendiri. */
export function Settings() {
  return (
    <>
      <Header />
      <PageHeader title='Pengaturan' />
      <Main fixed>
        <div className='-m-1 flex min-h-0 flex-1 overflow-y-hidden p-1'>
          <Outlet />
        </div>
      </Main>
    </>
  )
}
