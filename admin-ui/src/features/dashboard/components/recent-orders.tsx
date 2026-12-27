import { formatDistanceToNow } from 'date-fns'
import { Link } from '@tanstack/react-router'
import { PackageIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { StatusBadge } from '@/features/orders/components/status-badge'
import { formatRupiah } from '@/features/orders/data/labels'
import { type Order } from '@/features/orders/data/orders-api'

type Props = { orders: Order[]; mode: 'admin' | 'user' }

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

/** Empat pesanan terbaru, klik untuk membuka detail. */
export function RecentOrders({ orders, mode }: Props) {
  const isAdmin = mode === 'admin'
  const detailPath = isAdmin ? '/orders/$orderId' : '/my-services/$orderId'

  if (orders.length === 0) {
    return (
      <div className='flex h-full flex-col items-center justify-center gap-2 py-10 text-center'>
        <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
          <HugeiconsIcon icon={PackageIcon} className='size-5' />
        </div>
        <p className='text-sm font-medium'>Belum ada pesanan</p>
        <p className='text-sm text-muted-foreground'>
          {isAdmin
            ? 'Pesanan user akan muncul di sini.'
            : 'Layanan yang Anda pesan akan muncul di sini.'}
        </p>
      </div>
    )
  }

  return (
    <ul className='space-y-1'>
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            to={detailPath}
            params={{ orderId: order.id }}
            className='-mx-2 flex items-center gap-3 rounded-sm px-2 py-2.5 transition-colors hover:bg-muted/60'
          >
            {isAdmin ? (
              <Avatar className='size-9'>
                <AvatarFallback className='text-xs font-medium text-muted-foreground'>
                  {initials(order.customer.name)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <span className='flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={PackageIcon} className='size-4' />
              </span>
            )}
            <span className='grid min-w-0 flex-1 gap-0.5'>
              <span className='truncate text-sm font-medium'>
                {isAdmin ? order.customer.name : order.service.name}
              </span>
              <span className='truncate text-xs text-muted-foreground'>
                {isAdmin ? order.service.name : order.code}
                {' · '}
                {formatDistanceToNow(new Date(order.createdAt), {
                  addSuffix: true,
                  locale: localeId,
                })}
              </span>
            </span>
            <span className='flex shrink-0 flex-col items-end gap-1'>
              {order.invoice && (
                <span className='text-sm font-medium tabular-nums'>
                  {formatRupiah(order.invoice.amount)}
                </span>
              )}
              <StatusBadge status={order.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
