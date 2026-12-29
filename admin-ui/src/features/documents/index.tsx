import { useCallback } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { File01Icon, HardDriveIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useAuthStore } from '@/stores/auth-store'
import { formatBytes } from '@/lib/files'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import {
  DocumentsList,
  type DocumentsListState,
} from './components/documents-list'
import { useDocumentsSummary } from './data/documents-api'

const route = getRouteApi('/_authenticated/documents/')

/** Menu Dokumen (admin): semua file dari seluruh user. */
export function Documents() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const isAdmin = useAuthStore((state) => state.auth.user?.role) === 'admin'
  const { data: summary } = useDocumentsSummary(isAdmin)

  const state: DocumentsListState = {
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    search: search.search ?? '',
    source: search.source,
    sortBy: search.sortBy,
    order: search.order,
  }

  const onChange = useCallback(
    (next: Partial<DocumentsListState>) =>
      navigate({
        search: (prev) => {
          const merged = { ...prev, ...next }
          // nilai bawaan tidak ditulis di URL
          return {
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            pageSize:
              merged.pageSize && merged.pageSize !== 10
                ? merged.pageSize
                : undefined,
            search: merged.search || undefined,
            source: merged.source,
            sortBy: merged.sortBy,
            order: merged.sortBy ? merged.order : undefined,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  const cards = [
    {
      label: 'Total File',
      icon: File01Icon,
      value: summary ? String(summary.count) : null,
    },
    {
      label: 'Total Ukuran',
      icon: HardDriveIcon,
      value: summary ? formatBytes(summary.totalSize) : null,
    },
  ]

  return (
    <>
      <Header />
      <PageHeader title='Dokumen' />
      <Main className='flex flex-col gap-6'>
        {/* ringkasan total hanya untuk admin */}
        {isAdmin && (
          <div className='grid gap-4 sm:grid-cols-2'>
            {cards.map((card) => (
              <div
                key={card.label}
                className='flex items-center gap-4 rounded-sm border bg-card px-5 py-4'
              >
                <span className='flex size-10 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                  <HugeiconsIcon icon={card.icon} className='size-5' />
                </span>
                <div>
                  <p className='text-sm text-muted-foreground'>{card.label}</p>
                  {card.value === null ? (
                    <Skeleton className='mt-1 h-6 w-20' />
                  ) : (
                    <p className='text-xl font-semibold tabular-nums'>
                      {card.value}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <DocumentsList {...state} onChange={onChange} />
      </Main>
    </>
  )
}
