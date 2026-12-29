import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { type UserRole } from '@/stores/auth-store'
import { api } from '@/lib/api'
import type {
  InvoicePayment,
  InvoiceStatus,
} from '@/features/invoices/data/invoices-api'

export type ServiceCategory = 'expert_judgement' | 'tutoring' | 'editorial'
export type OrderStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

export type ServiceItem = {
  id: number
  category: ServiceCategory
  name: string
  description: string | null
  price: number
  unit: string
}

export type Order = {
  id: string
  code: string
  status: OrderStatus
  notes: string | null
  service: ServiceItem
  customer: { id: string; name: string; email: string; phone: string | null }
  invoice: {
    id: string
    code: string
    amount: number
    status: InvoiceStatus
    paidAt: string | null
    payment: InvoicePayment
  } | null
  /** Pertama kali file hasil dikirim admin. */
  deliveredAt: string | null
  createdAt: string
  updatedAt: string
}

export type OrdersPage = {
  data: Order[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type OrderMessage = {
  id: string
  body: string
  sender: { id: string; name: string; role: UserRole }
  /** File yang dikirim lewat diskusi. */
  attachments: { id: string; name: string; mimeType: string; size: number }[]
  createdAt: string
}

export type OrderSortField =
  'service' | 'customer' | 'createdAt' | 'amount' | 'status'

export type OrdersQuery = {
  page: number
  limit: number
  status?: OrderStatus
  search?: string
  sortBy?: OrderSortField
  order?: 'asc' | 'desc'
}

export function useServices() {
  return useQuery({
    queryKey: ['services'],
    queryFn: async () => (await api.get<ServiceItem[]>('/services')).data,
    staleTime: 5 * 60 * 1000,
  })
}

/** GET /orders: mahasiswa menerima pesanannya sendiri, admin semua pesanan. */
export function useOrders(query: OrdersQuery) {
  return useQuery({
    queryKey: ['orders', 'list', query],
    queryFn: async () =>
      (
        await api.get<OrdersPage>('/orders', {
          params: { ...query, search: query.search || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

export type ProgressStep = {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done'
  dueDate: string | null
  completedAt: string | null
}

/** Langkah kerja pesanan dari menu Tugas, untuk timeline progres. */
export function useOrderProgress(orderId: string, enabled = true) {
  return useQuery({
    queryKey: ['orders', 'progress', orderId],
    queryFn: async () =>
      (await api.get<ProgressStep[]>(`/orders/${orderId}/progress`)).data,
    enabled,
    refetchInterval: 30000,
  })
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ['orders', 'detail', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    retry: false,
    // status yang diubah admin ikut terlihat oleh mahasiswa
    refetchInterval: 15000,
  })
}

/** Pesan diskusi; diperbarui berkala agar balasan muncul tanpa refresh. */
export function useOrderMessages(orderId: string) {
  return useQuery({
    queryKey: ['orders', 'messages', orderId],
    queryFn: async () =>
      (await api.get<OrderMessage[]>(`/orders/${orderId}/messages`)).data,
    refetchInterval: 5000,
  })
}

export type UnpaidService = { serviceId: number; orderId: string; code: string }

/** Layanan yang pesanannya belum dibayar: tidak bisa dipesan lagi sampai lunas. */
export function useUnpaidServices(enabled = true) {
  return useQuery({
    queryKey: ['orders', 'unpaid-services'],
    queryFn: async () =>
      (await api.get<UnpaidService[]>('/orders/unpaid-services')).data,
    enabled,
  })
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: { serviceId: number; notes?: string }) =>
      (await api.post<Order>('/orders', body)).data,
    onSuccess: () =>
      Promise.all(
        ['orders', 'dashboard'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
    onError: () => {},
  })
}

/** User membatalkan pesanannya sendiri (belum dikonfirmasi dan belum dibayar). */
export function useCancelOrder(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await api.post(`/orders/${orderId}/cancel`)
    },
    onSuccess: () => {
      for (const key of ['orders', 'invoices', 'dashboard', 'schedules'])
        void queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: () => {},
  })
}

export function useUpdateOrderStatus(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (status: OrderStatus) =>
      (await api.patch<Order>(`/orders/${orderId}/status`, { status })).data,
    onSuccess: (order) => {
      queryClient.setQueryData(['orders', 'detail', orderId], order)
      // daftar dan badge jumlah di sidebar ikut diperbarui
      void queryClient.invalidateQueries({ queryKey: ['orders', 'count'] })
      // membatalkan pesanan ikut membatalkan tagihannya
      void queryClient.invalidateQueries({ queryKey: ['invoices'] })
      return queryClient.invalidateQueries({ queryKey: ['orders', 'list'] })
    },
    onError: () => {},
  })
}

export function useSendMessage(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: string) =>
      (await api.post<OrderMessage>(`/orders/${orderId}/messages`, { body }))
        .data,
    onSuccess: (message) =>
      queryClient.setQueryData<OrderMessage[]>(
        ['orders', 'messages', orderId],
        (prev) => [...(prev ?? []), message]
      ),
    onError: () => {},
  })
}

/** Kirim file di diskusi; tampil sebagai pesan dengan lampiran. */
export function useSendFile(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ file, body }: { file: File; body?: string }) => {
      const form = new FormData()
      form.append('source', 'discussion')
      if (body) form.append('body', body)
      form.append('file', file)
      return (
        await api.post<{ message: OrderMessage }>(
          `/orders/${orderId}/documents`,
          form
        )
      ).data.message
    },
    onSuccess: (message) => {
      queryClient.setQueryData<OrderMessage[]>(
        ['orders', 'messages', orderId],
        (prev) => [...(prev ?? []), message]
      )
      void queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: () => {},
  })
}
