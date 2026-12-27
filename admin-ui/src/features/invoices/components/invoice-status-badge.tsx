import { cn } from '@/lib/utils'
import { type InvoiceStatus } from '../data/invoices-api'
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_STYLES } from '../data/labels'

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        INVOICE_STATUS_STYLES[status]
      )}
    >
      {INVOICE_STATUS_LABELS[status]}
    </span>
  )
}
