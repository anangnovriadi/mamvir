import { getRouteApi } from '@tanstack/react-router'
import { PaymentReturn } from '@/features/payments/components/payment-return'
import { OrderDetailPage } from './order-detail-page'
import { OrdersPage } from './orders-page'

const myServicesRoute = getRouteApi('/_authenticated/my-services/')
const myServiceRoute = getRouteApi('/_authenticated/my-services/$orderId')
const ordersRoute = getRouteApi('/_authenticated/orders/')
const orderRoute = getRouteApi('/_authenticated/orders/$orderId')

/** Menu Layanan Saya (mahasiswa). */
export function MyServices() {
  return (
    <OrdersPage
      mode='user'
      search={myServicesRoute.useSearch()}
      navigate={myServicesRoute.useNavigate()}
    />
  )
}

export function MyServiceDetail() {
  const { orderId } = myServiceRoute.useParams()
  return (
    <>
      <PaymentReturn orderId={orderId} />
      <OrderDetailPage orderId={orderId} mode='user' />
    </>
  )
}

/** Menu Pesanan (admin, sekaligus mentor). */
export function AdminOrders() {
  return (
    <OrdersPage
      mode='admin'
      search={ordersRoute.useSearch()}
      navigate={ordersRoute.useNavigate()}
    />
  )
}

export function AdminOrderDetail() {
  const { orderId } = orderRoute.useParams()
  return <OrderDetailPage orderId={orderId} mode='admin' />
}
