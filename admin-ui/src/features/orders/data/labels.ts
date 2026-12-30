import { type OrderStatus, type ServiceCategory } from './orders-api'

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Menunggu Pembayaran',
  in_progress: 'Berjalan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

/** Warna lembut per status, terbaca di tema terang dan gelap. */
export const STATUS_STYLES: Record<OrderStatus, string> = {
  pending:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300',
  in_progress:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300',
  completed:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
  cancelled: 'border-border bg-muted text-muted-foreground',
}

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  expert_judgement: 'Expert Judgement',
  tutoring: 'Tutoring & Asistensi',
  editorial: 'Editorial & Konversi',
}

export const ORDER_STATUSES = Object.keys(STATUS_LABELS) as OrderStatus[]

export function formatRupiah(value: number) {
  // spasi tak terputus agar Rp dan angka tidak terpisah baris
  return `Rp\u00A0${value.toLocaleString('id-ID')}`
}
