import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  BubbleChatIcon,
  Calendar03Icon,
  CreditCardIcon,
  FileClockIcon,
  FileDownloadIcon,
  Invoice01Icon,
  PackageIcon,
  PackageProcessIcon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { type IconSvgElement } from '@hugeicons/react'
import { api } from '@/lib/api'

export type NotificationType =
  | 'order_created'
  | 'message'
  | 'order_status'
  | 'invoice_paid'
  | 'schedule'
  | 'payment_confirmation'
  | 'review'
  | 'deliverable'
  | 'files_expiring'

export type AppNotification = {
  id: string
  type: NotificationType
  title: string
  body: string
  orderId: string | null
  orderCode: string | null
  read: boolean
  createdAt: string
}

export type NotificationsPage = {
  data: AppNotification[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type NotificationCounts = { total: number; unread: number }

export const NOTIFICATION_ICONS: Record<NotificationType, IconSvgElement> = {
  order_created: PackageIcon,
  message: BubbleChatIcon,
  order_status: PackageProcessIcon,
  invoice_paid: CreditCardIcon,
  schedule: Calendar03Icon,
  payment_confirmation: Invoice01Icon,
  review: StarIcon,
  deliverable: FileDownloadIcon,
  files_expiring: FileClockIcon,
}

// notifikasi baru dicek berkala, cukup ringan karena hanya angka
const POLL_MS = 30_000

export function useNotifications(
  query: { page: number; limit: number; unread?: boolean },
  options: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: ['notifications', 'list', query],
    queryFn: async () =>
      (
        await api.get<NotificationsPage>('/notifications', {
          params: { ...query, unread: query.unread || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
    refetchInterval: POLL_MS,
    enabled: options.enabled ?? true,
  })
}

export function useNotificationCounts() {
  return useQuery({
    queryKey: ['notifications', 'counts'],
    queryFn: async () =>
      (await api.get<NotificationCounts>('/notifications/counts')).data,
    refetchInterval: POLL_MS,
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}
