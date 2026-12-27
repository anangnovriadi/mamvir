import {
  Globe02Icon,
  Megaphone01Icon,
  MoreHorizontalCircle01Icon,
  ServerStack01Icon,
  ShoppingBag01Icon,
  SoftwareIcon,
  UserAccountIcon,
  Building03Icon,
  BankIcon,
  CreditCardIcon,
  Undo02Icon,
} from '@hugeicons/core-free-icons'
import { type IconSvgElement } from '@hugeicons/react'
import { formatRupiah } from '@/features/orders/data/labels'

export type FinanceEntryType = 'income' | 'expense'

export const EXPENSE_CATEGORIES = [
  'server',
  'domain',
  'software',
  'marketing',
  'mentor_fee',
  'operational',
  'withdrawal_fee',
  'refund',
  'other_expense',
] as const

/** Hanya pengeluaran yang dicatat manual; pemasukan otomatis dari pesanan. */
export type FinanceCategory = (typeof EXPENSE_CATEGORIES)[number]

export const CATEGORY_META: Record<
  FinanceCategory | 'order' | 'payment_gateway',
  { label: string; icon: IconSvgElement }
> = {
  order: { label: 'Pesanan', icon: ShoppingBag01Icon },
  server: { label: 'Server dan hosting', icon: ServerStack01Icon },
  domain: { label: 'Domain', icon: Globe02Icon },
  software: { label: 'Software dan langganan', icon: SoftwareIcon },
  marketing: { label: 'Marketing dan iklan', icon: Megaphone01Icon },
  mentor_fee: { label: 'Honor mentor', icon: UserAccountIcon },
  operational: { label: 'Operasional', icon: Building03Icon },
  withdrawal_fee: { label: 'Biaya penarikan dana', icon: BankIcon },
  refund: { label: 'Refund ke user', icon: Undo02Icon },
  payment_gateway: { label: 'Biaya payment gateway', icon: CreditCardIcon },
  other_expense: {
    label: 'Pengeluaran lain',
    icon: MoreHorizontalCircle01Icon,
  },
}

/** Bulan berjalan dalam format YYYY-MM. */
export function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function monthDate(month: string) {
  return new Date(`${month}-01T00:00:00`)
}

/** Singkat untuk sumbu grafik: 1,5 jt, 750 rb. */
export function shortRupiah(value: number) {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_000_000)
    return `${sign}${(abs / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)} rb`
  return String(value)
}

/** Rupiah bertanda, misalnya -Rp150.000 untuk laba negatif. */
export function signedRupiah(value: number) {
  return `${value < 0 ? '-' : ''}${formatRupiah(Math.abs(value))}`
}
