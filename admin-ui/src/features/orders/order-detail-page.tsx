import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { OrderDetail } from './components/order-detail'

type Props = { orderId: string; mode: 'user' | 'admin' }

export function OrderDetailPage({ orderId, mode }: Props) {
  const isUser = mode === 'user'
  return (
    <>
      <Header />
      <PageHeader
        title='Detail Pesanan'
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          isUser
            ? { label: 'Layanan Saya', to: '/my-services' }
            : { label: 'Pesanan', to: '/orders' },
        ]}
      />
      {/* muat satu layar: diskusi dan info pesanan menggulir di dalam panelnya masing-masing */}
      <Main fixed>
        <OrderDetail orderId={orderId} mode={mode} />
      </Main>
    </>
  )
}
