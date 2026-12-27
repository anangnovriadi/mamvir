import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { type InvoicesSummary } from '@/features/invoices/data/invoices-api'
import { useSchedulesSummary } from '@/features/schedules/data/schedules-api'
import { sidebarData } from './data/sidebar-data'
import { type NavItem } from './types'

/** Jumlah pesanan berstatus Berjalan, untuk badge menu Pesanan (admin). */
function useInProgressOrders(enabled: boolean) {
  return useQuery({
    queryKey: ['orders', 'count', 'in_progress'],
    queryFn: async () =>
      (
        await api.get<{ meta: { total: number } }>('/orders', {
          params: { status: 'in_progress', limit: 1 },
        })
      ).data.meta.total,
    enabled,
    refetchInterval: 30_000,
  })
}

/** Jumlah tagihan belum bayar, untuk badge menu Tagihan (admin). */
function useUnpaidInvoices(enabled: boolean) {
  return useQuery({
    // kunci yang sama dengan ringkasan di halaman Tagihan, jadi ikut diperbarui
    queryKey: ['invoices', 'summary'],
    queryFn: async () =>
      (await api.get<InvoicesSummary>('/invoices/summary')).data,
    select: (summary) => summary.unpaid.count,
    enabled,
    refetchInterval: 30_000,
  })
}

/** Menu sidebar untuk role yang sedang login; grup yang jadi kosong ikut disembunyikan. */
export function useNavGroups() {
  const role = useAuthStore((state) => state.auth.user?.role)
  const { data: inProgress } = useInProgressOrders(role === 'admin')
  const { data: unpaid } = useUnpaidInvoices(role === 'admin')
  const { data: schedules } = useSchedulesSummary(role === 'admin')
  const today = schedules?.today

  const withBadge = (item: NavItem): NavItem => {
    if (item.liveBadge === 'inProgressOrders') {
      return {
        ...item,
        badge: inProgress ? String(inProgress) : undefined,
        badgeTooltip: `${inProgress} pesanan sedang berjalan`,
      }
    }
    if (item.liveBadge === 'todaySchedules') {
      return {
        ...item,
        badge: today ? String(today) : undefined,
        badgeTooltip: `${today} sesi hari ini`,
      }
    }
    if (item.liveBadge === 'unpaidInvoices') {
      return {
        ...item,
        badge: unpaid ? String(unpaid) : undefined,
        badgeTooltip: `${unpaid} tagihan belum dibayar`,
      }
    }
    return item
  }

  return sidebarData.navGroups
    .map((group) => ({
      ...group,
      items: group.items
        .filter(
          (item) =>
            !item.roles || (role !== undefined && item.roles.includes(role))
        )
        .map(withBadge),
    }))
    .filter((group) => group.items.length > 0)
}
