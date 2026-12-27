import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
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
}

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () =>
      (await api.get<AdminDashboard | StudentDashboard>('/dashboard')).data,
  })
}
