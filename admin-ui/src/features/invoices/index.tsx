import { useCallback } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import {
  InvoicesList,
  type InvoicesListState,
} from './components/invoices-list'
import { SummaryCards } from './components/summary-cards'

const route = getRouteApi('/_authenticated/invoices/')

/** Menu Tagihan (admin): siapa yang sudah bayar dan belum. */
export function Invoices() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const state: InvoicesListState = {
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    search: search.search ?? '',
    status: search.status,
  }

  const onChange = useCallback(
    (next: Partial<InvoicesListState>) =>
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
            status: merged.status,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  return (
    <>
      <Header />
      <PageHeader title='Tagihan' />
      <Main className='flex flex-col gap-6'>
        <SummaryCards />
        <InvoicesList {...state} onChange={onChange} />
      </Main>
    </>
  )
}
