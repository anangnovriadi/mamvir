import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'

export type ScheduleMode = 'online' | 'offline'
export type ScheduleStatus = 'scheduled' | 'done' | 'cancelled'
export type ScheduleRange = 'upcoming' | 'past' | 'all'

export type Schedule = {
  id: string
  title: string
  startsAt: string
  endsAt: string
  durationMinutes: number
  mode: ScheduleMode
  location: string | null
  notes: string | null
  status: ScheduleStatus
  order: { id: string; code: string; serviceName: string }
  customer: { id: string; name: string }
}

export type SchedulesPage = {
  data: Schedule[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type ScheduleInput = {
  orderId: string
  title: string
  startsAt: string
  durationMinutes: number
  mode: ScheduleMode
  location: string | null
  notes: string | null
}

export type SchedulesQuery = {
  page: number
  limit: number
  range: ScheduleRange
  search?: string
}

export function useSchedules(query: SchedulesQuery) {
  return useQuery({
    queryKey: ['schedules', 'list', query],
    queryFn: async () =>
      (
        await api.get<SchedulesPage>('/schedules', {
          params: { ...query, search: query.search || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

/** Sesi dalam rentang tampilan kalender (from dan to dalam jam lokal, dikirim sebagai ISO). */
export function useCalendarSchedules(from: Date, to: Date) {
  return useQuery({
    queryKey: ['schedules', 'calendar', from.toISOString(), to.toISOString()],
    queryFn: async () =>
      (
        await api.get<Schedule[]>('/schedules/calendar', {
          params: { from: from.toISOString(), to: to.toISOString() },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

/** Jumlah sesi hari ini dan 7 hari ke depan, mengikuti jam lokal admin. */
export function useSchedulesSummary(enabled = true) {
  return useQuery({
    queryKey: ['schedules', 'summary'],
    queryFn: async () => {
      const dayStart = new Date()
      dayStart.setHours(0, 0, 0, 0)
      return (
        await api.get<{ today: number; week: number }>('/schedules/summary', {
          params: { dayStart: dayStart.toISOString() },
        })
      ).data
    },
    enabled,
    refetchInterval: 60_000,
  })
}

export function useSchedulableOrders(enabled: boolean) {
  return useQuery({
    queryKey: ['schedules', 'orders'],
    queryFn: async () =>
      (
        await api.get<
          {
            id: string
            code: string
            serviceName: string
            customerName: string
          }[]
        >('/schedules/orders')
      ).data,
    enabled,
  })
}

export function useOrderSchedules(orderId: string) {
  return useQuery({
    queryKey: ['schedules', 'order', orderId],
    queryFn: async () =>
      (await api.get<Schedule[]>(`/orders/${orderId}/schedules`)).data,
  })
}

function useInvalidateSchedules() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['schedules'] })
}

export function useCreateSchedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (body: ScheduleInput) =>
      (await api.post<Schedule>('/schedules', body)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export function useUpdateSchedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async ({
      id,
      ...changes
    }: Partial<Omit<ScheduleInput, 'orderId'>> & {
      id: string
      status?: ScheduleStatus
    }) => (await api.patch<Schedule>(`/schedules/${id}`, changes)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export function useDeleteSchedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/schedules/${id}`)
    },
    onSuccess: invalidate,
    onError: () => {},
  })
}
