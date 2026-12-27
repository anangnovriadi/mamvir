import { useNavigate } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import {
  type AppNotification,
  useMarkNotificationRead,
} from './notifications-api'

/** Klik notifikasi: tandai dibaca, lalu buka pesanan terkait. */
export function useOpenNotification() {
  const navigate = useNavigate()
  const role = useAuthStore((state) => state.auth.user?.role)
  const markRead = useMarkNotificationRead()

  return (notification: AppNotification) => {
    if (!notification.read) markRead.mutate(notification.id)
    if (!notification.orderId) return
    navigate({
      to: role === 'admin' ? '/orders/$orderId' : '/my-services/$orderId',
      params: { orderId: notification.orderId },
    })
  }
}
