import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { SettingsProfile } from '.'

/** Halaman Profil, terpisah dari Pengaturan. */
export function ProfilePage() {
  return (
    <>
      <Header />
      <PageHeader title='Profil' />
      <Main fixed>
        <SettingsProfile />
      </Main>
    </>
  )
}
