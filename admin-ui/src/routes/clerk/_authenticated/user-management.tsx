/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react'
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { useAuth, UserButton } from '@clerk/react'
import { ClerkLogo } from '@/assets/clerk-logo'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { LearnMore } from '@/components/learn-more'
import { PageLoader } from '@/components/page-loader'
import { UsersDialogs } from '@/features/users/components/users-dialogs'
import { UsersPrimaryButtons } from '@/features/users/components/users-primary-buttons'
import { UsersProvider } from '@/features/users/components/users-provider'
import { UsersTable } from '@/features/users/components/users-table'
import { users } from '@/features/users/data/users'

export const Route = createFileRoute('/clerk/_authenticated/user-management')({
  component: UserManagement,
})

function UserManagement() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const { isLoaded, isSignedIn } = useAuth()

  if (!isLoaded) {
    return <PageLoader />
  }

  if (!isSignedIn) {
    return <Unauthorized />
  }

  return (
    <UsersProvider>
      <Header>
        <UserButton />
      </Header>
      <PageHeader
        title='Daftar Pengguna'
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Clerk' }]}
        actions={<UsersPrimaryButtons />}
      />

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <UsersTable data={users} navigate={navigate} search={search} />
      </Main>

      <UsersDialogs />
    </UsersProvider>
  )
}

const COUNTDOWN = 5 // Countdown second

function Unauthorized() {
  const navigate = useNavigate()
  const { history } = useRouter()

  const [opened, setOpened] = useState(true)
  const [cancelled, setCancelled] = useState(false)
  const [countdown, setCountdown] = useState(COUNTDOWN)

  // Set and run the countdown conditionally
  useEffect(() => {
    if (cancelled || opened) return
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [cancelled, opened])

  // Navigate to sign-in page when countdown hits 0
  useEffect(() => {
    if (countdown > 0) return
    navigate({ to: '/clerk/sign-in' })
  }, [countdown, navigate])

  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2'>
        <h1 className='text-[7rem] leading-tight font-medium'>401</h1>
        <span className='font-medium'>Tidak Diizinkan</span>
        <p className='text-center text-muted-foreground'>
          Anda harus masuk melalui Clerk{' '}
          <sup>
            <LearnMore open={opened} onOpenChange={setOpened}>
              <p>
                Halaman ini sama dengan halaman{' '}
                <Link
                  to='/users'
                  className='text-primary underline decoration-dashed underline-offset-2'
                >
                  Pengguna
                </Link>
                .{' '}
              </p>
              <p>
                Anda harus masuk menggunakan Clerk terlebih dahulu untuk
                mengakses halaman ini.
              </p>

              <p className='mt-4'>
                Setelah masuk, Anda dapat keluar atau menghapus akun melalui
                menu Profil Pengguna di halaman ini.
              </p>
            </LearnMore>
          </sup>
          <br />
          untuk mengakses halaman ini.
        </p>
        <div className='mt-6 flex gap-4'>
          <Button variant='outline' onClick={() => history.go(-1)}>
            Kembali
          </Button>
          <Button onClick={() => navigate({ to: '/clerk/sign-in' })}>
            <ClerkLogo className='invert' /> Masuk
          </Button>
        </div>
        <div className='mt-4 h-8 text-center'>
          {!cancelled && !opened && (
            <>
              <p>
                {countdown > 0
                  ? `Mengalihkan ke halaman masuk dalam ${countdown} detik`
                  : `Mengalihkan...`}
              </p>
              <Button variant='link' onClick={() => setCancelled(true)}>
                Batalkan Pengalihan
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
