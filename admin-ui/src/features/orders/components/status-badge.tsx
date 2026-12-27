import { cn } from '@/lib/utils'
import { STATUS_LABELS, STATUS_STYLES } from '../data/labels'
import { type OrderStatus } from '../data/orders-api'

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        STATUS_STYLES[status]
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}
