import { type InvoiceStatus } from './invoices-api'

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  unpaid: 'Belum Bayar',
  partial: 'Dibayar 50%',
  paid: 'Lunas',
  void: 'Dibatalkan',
}

export const INVOICE_STATUS_STYLES: Record<InvoiceStatus, string> = {
  unpaid:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300',
  partial:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300',
  paid: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
  void: 'border-border bg-muted text-muted-foreground',
}

export const INVOICE_STATUSES = Object.keys(
  INVOICE_STATUS_LABELS
) as InvoiceStatus[]
