import { type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

type Crumb = { label: string; to?: string }

type PageHeaderProps = {
  /** Nama halaman, tampil sebagai bagian terakhir breadcrumb. */
  title: string
  /** Induk halaman sebelum judul. Bawaan: Dashboard. */
  breadcrumbs?: Crumb[]
  /** Tombol aksi di sisi kanan. */
  actions?: ReactNode
}

function Separator() {
  return (
    <HugeiconsIcon
      icon={ArrowRight01Icon}
      className='size-3.5 text-muted-foreground/60'
    />
  )
}

/**
 * Bar breadcrumb putih selebar konten, terpisah dari header atas.
 * Diletakkan di antara <Header /> dan <Main>.
 */
export function PageHeader({
  title,
  breadcrumbs = [{ label: 'Dashboard', to: '/' }],
  actions,
}: PageHeaderProps) {
  return (
    <div className='w-full px-4 pt-6'>
      <div className='flex min-h-13 flex-wrap items-center justify-between gap-3 rounded-sm border bg-card px-4 py-2'>
        <h1 className='sr-only'>{title}</h1>
        <nav aria-label='Breadcrumb'>
          <ol className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
            {breadcrumbs.map((crumb) => (
              <li key={crumb.label} className='flex items-center gap-2'>
                {crumb.to ? (
                  <Link
                    to={crumb.to}
                    className='transition-colors hover:text-foreground'
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span>{crumb.label}</span>
                )}
                <Separator />
              </li>
            ))}
            <li>
              <span aria-current='page' className='font-medium text-foreground'>
                {title}
              </span>
            </li>
          </ol>
        </nav>
        {actions && (
          // HP: baris sendiri di bawah breadcrumb, selebar kartu
          <div className='-mx-4 flex w-[calc(100%+2rem)] items-center gap-2 border-t px-4 pt-2 max-sm:*:flex-1 sm:mx-0 sm:w-auto sm:border-0 sm:px-0 sm:pt-0'>
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
