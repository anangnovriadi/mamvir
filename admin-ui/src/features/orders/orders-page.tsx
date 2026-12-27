import { useCallback, useState } from 'react'
import { Add01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { CreateOrderDialog } from './components/create-order-dialog'
import { OrdersList, type OrdersListState } from './components/orders-list'
import { type OrderSortField, type OrderStatus } from './data/orders-api'

type Search = {
  page?: number
  pageSize?: number
  search?: string
  status?: OrderStatus
  sortBy?: OrderSortField
  order?: 'asc' | 'desc'
}

type Props = {
  mode: 'user' | 'admin'
  search: Search
  navigate: (opts: {
    search: (prev: Search) => Search
    replace?: boolean
  }) => void
}

/** Daftar pesanan: Layanan Saya (mahasiswa) atau Pesanan (admin). */
export function OrdersPage({ mode, search, navigate }: Props) {
  const [creating, setCreating] = useState(false)
  const state: OrdersListState = {
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    search: search.search ?? '',
    status: search.status,
    sortBy: search.sortBy,
    order: search.order,
  }

  const onChange = useCallback(
    (next: Partial<OrdersListState>) =>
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
            sortBy: merged.sortBy,
            order: merged.sortBy ? merged.order : undefined,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  const isUser = mode === 'user'

  return (
    <>
      <Header />
      <PageHeader
        title={isUser ? 'Layanan Saya' : 'Pesanan'}
        actions={
          isUser && (
            <Button size='sm' onClick={() => setCreating(true)}>
              <HugeiconsIcon icon={Add01Icon} className='size-4' />
              Pesan Layanan
            </Button>
          )
        }
      />
      <Main>
        <OrdersList
          mode={mode}
          {...state}
          onChange={onChange}
          onCreate={isUser ? () => setCreating(true) : undefined}
        />
      </Main>
      {isUser && (
        <CreateOrderDialog open={creating} onOpenChange={setCreating} />
      )}
    </>
  )
}
