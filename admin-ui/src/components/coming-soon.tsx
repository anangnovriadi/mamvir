import { Link } from '@tanstack/react-router'
import { ArrowLeft01Icon, Telescope01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'

type ComingSoonProps = {
  /** Nama halaman untuk breadcrumb. */
  title?: string
}

/** Halaman yang belum tersedia, tetap di dalam layout dashboard. */
export function ComingSoon({ title = 'Segera Hadir' }: ComingSoonProps) {
  return (
    <>
      <Header />
      <PageHeader title={title} />
      <Main className='flex flex-1 flex-col'>
        <div className='flex flex-1 flex-col items-center justify-center rounded-sm border bg-card px-6 py-20 text-center'>
          <div className='flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={Telescope01Icon} className='size-8' />
          </div>
          <span className='mt-5 rounded-sm border px-2 py-0.5 text-xs font-medium text-muted-foreground'>
            Segera Hadir
          </span>
          <h2 className='mt-3 text-xl font-semibold tracking-tight'>
            {title === 'Segera Hadir'
              ? 'Halaman sedang disiapkan'
              : `${title} sedang disiapkan`}
          </h2>
          <p className='mt-2 max-w-sm text-sm text-muted-foreground'>
            Fitur ini sedang kami kembangkan. Nantikan pembaruan selanjutnya
            dalam waktu dekat.
          </p>
          <Button variant='outline' size='sm' className='mt-6' asChild>
            <Link to='/'>
              <HugeiconsIcon icon={ArrowLeft01Icon} className='size-4' />
              Kembali ke Dashboard
            </Link>
          </Button>
        </div>
      </Main>
    </>
  )
}
