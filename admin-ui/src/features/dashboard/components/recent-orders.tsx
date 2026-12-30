import { formatDistanceToNowStrict } from 'date-fns'
import { Link } from '@tanstack/react-router'
import { ArrowRight01Icon, PackageIcon } from '@hugeicons/core-free-icons'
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
    <ul className='divide-y border-t'>
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            to={detailPath}
            params={{ orderId: order.id }}
            className='flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-6'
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
            <span className='grid min-w-0 flex-1 gap-1'>
              {/* HP (user): nama dan harga di baris atas, kode, waktu, dan status di bawah */}
              <span className='flex min-w-0 items-center justify-between gap-3'>
                <span className='truncate text-sm font-medium'>
                  {isAdmin ? order.customer.name : order.service.name}
                </span>
                {!isAdmin && order.invoice && (
                  <span className='shrink-0 text-sm font-semibold tabular-nums sm:hidden'>
                    {formatRupiah(order.invoice.amount)}
                  </span>
                )}
              </span>
              <span className='flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
                {isAdmin ? (
                  <span className='truncate'>{order.service.name}</span>
                ) : (
                  <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap'>
                    {order.code}
                  </span>
                )}
                {/* kartu admin sempit: nama layanan saja agar tidak terpotong */}
                {!isAdmin && (
                  <span className='min-w-0 flex-1 truncate max-[380px]:invisible'>
                    {formatDistanceToNowStrict(new Date(order.createdAt), {
                      addSuffix: true,
                      locale: localeId,
                    })}
                  </span>
                )}
                {/* HP (user): status di bawah harga; di layar sangat sempit waktu disembunyikan daripada terpotong */}
                {!isAdmin && (
                  <span className='shrink-0 sm:hidden'>
                    <StatusBadge status={order.status} />
                  </span>
                )}
              </span>
            </span>
            {isAdmin ? (
              <span className='flex shrink-0 flex-col items-end gap-1'>
                {order.invoice && (
                  <span className='text-sm font-medium tabular-nums'>
                    {formatRupiah(order.invoice.amount)}
                  </span>
                )}
                <StatusBadge status={order.status} />
              </span>
            ) : (
              <>
                <span className='hidden shrink-0 sm:block'>
                  <StatusBadge status={order.status} />
                </span>
                {order.invoice && (
                  <span className='hidden w-28 shrink-0 text-end text-sm font-semibold tabular-nums sm:block'>
                    {formatRupiah(order.invoice.amount)}
                  </span>
                )}
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  className='size-4 shrink-0 text-muted-foreground'
                />
              </>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
