import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaymentStage } from '@/features/invoices/data/invoices-api'
import { type Order } from '@/features/orders/data/orders-api'

export type AdminDashboard = {
  role: 'admin'
  stats: {
    revenue: number
    paidCount: number
    activeOrders: number
    pendingOrders: number
    students: number
    unpaidAmount: number
    unpaidCount: number
  }
  monthlyRevenue: { month: string; amount: number }[]
  recentOrders: Order[]
}

export type StudentDashboard = {
  role: 'user'
  stats: {
    pending: number
    inProgress: number
    completed: number
    unpaidAmount: number
    unpaidCount: number
  }
  recentOrders: Order[]
  /** Pesanan selesai yang belum diulas (maksimal tiga). */
  pendingReviews: { orderId: string; code: string; serviceName: string }[]
  /** Maksimal lima tagihan belum dibayar, terlama dulu. */
  unpaidInvoices: {
    id: string
    code: string
    amount: number
    /** Nominal dan tahap yang dibayar sekarang. */
    amountDue: number
    stage: PaymentStage | null
    createdAt: string
    order: { id: string; code: string; serviceName: string }
  }[]
}

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () =>
      (await api.get<AdminDashboard | StudentDashboard>('/dashboard')).data,
  })
}
