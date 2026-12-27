/* eslint-disable react-refresh/only-export-components */
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { ClerkProvider } from '@clerk/react'
import { Key01Icon, LinkSquare02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'

export const Route = createFileRoute('/clerk')({
  component: RouteComponent,
})

// Import your Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

function RouteComponent() {
  if (!PUBLISHABLE_KEY) {
    return <MissingClerkPubKey />
  }

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      afterSignOutUrl='/clerk/sign-in'
      signInUrl='/clerk/sign-in'
      signUpUrl='/clerk/sign-up'
      signInFallbackRedirectUrl='/clerk/user-management'
      signUpFallbackRedirectUrl='/clerk/user-management'
    >
      <Outlet />
    </ClerkProvider>
  )
}

function MissingClerkPubKey() {
  const codeBlock =
    'bg-foreground/10 rounded-sm py-0.5 px-1 text-xs text-foreground font-medium'
  return (
    <AuthenticatedLayout>
      <div className='bg-backgroundh-16 flex justify-between p-4'>
        <SidebarTrigger variant='outline' className='scale-125 sm:scale-100' />
        <div className='space-x-4'>
          <ThemeSwitch />
        </div>
      </div>
      <Main className='flex flex-col items-center justify-start'>
        <div className='max-w-2xl'>
          <Alert>
            <HugeiconsIcon icon={Key01Icon} className='size-4' />
            <AlertTitle>Publishable Key tidak ditemukan</AlertTitle>
            <AlertDescription>
              <p className='text-balance'>
                Anda perlu membuat publishable key dari Clerk dan menyimpannya
                di file <code className={codeBlock}>.env</code>.
              </p>
            </AlertDescription>
          </Alert>

          <h1 className='mt-4 text-2xl font-medium'>Atur API key Clerk Anda</h1>
          <div className='mt-4 flex flex-col gap-y-4 text-foreground/75'>
            <ol className='list-inside list-decimal space-y-1.5'>
              <li>
                Di dasbor{' '}
                <a
                  href='https://go.clerk.com/GttUAaK'
                  target='_blank'
                  className='underline decoration-dashed underline-offset-4 hover:decoration-solid'
                >
                  Clerk
                  <sup>
                    <HugeiconsIcon
                      icon={LinkSquare02Icon}
                      className='inline-block size-4'
                    />
                  </sup>
                </a>
                , buka halaman API keys.
              </li>
              <li>
                Di bagian <strong>Quick Copy</strong>, salin Publishable Key
                Clerk Anda.
              </li>
              <li>
                Ubah nama <code className={codeBlock}>.env.example</code>{' '}
                menjadi <code className={codeBlock}>.env</code>
              </li>
              <li>
                Tempelkan key Anda ke file{' '}
                <code className={codeBlock}>.env</code>.
              </li>
            </ol>
            <p>Hasil akhirnya akan terlihat seperti berikut:</p>

            <div className='@container space-y-2 rounded-sm bg-slate-800 px-3 py-3 text-sm text-slate-200'>
              <span className='ps-1'>.env</span>
              <pre className='overflow-auto overscroll-x-contain rounded-sm bg-slate-950 px-2 py-1 text-xs'>
                <code>
                  <span className='before:text-slate-400 md:before:pe-2 md:before:content-["1."]'>
                    VITE_CLERK_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
                  </span>
                </code>
              </pre>
            </div>
          </div>

          <Separator className='my-4 w-full' />

          <Alert>
            <AlertTitle>Integrasi Clerk Bersifat Opsional</AlertTitle>
            <AlertDescription>
              <p className='text-balance'>
                Seluruh integrasi Clerk berada di dalam{' '}
                <code className={codeBlock}>src/routes/clerk</code>. Jika Anda
                berencana memakai Clerk sebagai layanan autentikasi, sebaiknya
                letakkan <code className={codeBlock}>ClerkProvider</code> di
                root route.
              </p>
              <p>
                Namun, jika Anda tidak berencana memakai Clerk, Anda dapat
                menghapus direktori ini beserta dependensi terkaitnya dengan
                aman: <code className={codeBlock}>@clerk/react</code>.
              </p>
              <p className='mt-2 text-sm'>
                Pengaturan ini bersifat modular dan tidak akan memengaruhi
                bagian lain aplikasi.
              </p>
            </AlertDescription>
          </Alert>
        </div>
      </Main>
    </AuthenticatedLayout>
  )
}
