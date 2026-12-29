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
  /** Permintaan ganti jadwal terbaru dari user. */
  reschedule: {
    id: string
    status: 'pending' | 'approved' | 'rejected'
    proposedStartsAt: string
    reason: string | null
    responseNote: string | null
    createdAt: string
  } | null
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

/** Jadwal Saya (role user): sesi dari semua pesanannya. */
export function useMySchedules() {
  return useQuery({
    queryKey: ['schedules', 'mine'],
    queryFn: async () => (await api.get<Schedule[]>('/schedules/mine')).data,
    // perubahan jadwal dari mentor ikut terlihat
    refetchInterval: 60_000,
  })
}

export type UnscheduledOrder = {
  orderId: string
  code: string
  serviceName: string
  createdAt: string
  invoice: {
    id: string
    code: string
    amount: number
    status: 'unpaid' | 'paid' | 'void'
  } | null
}

/** Pesanan Tutoring user yang belum punya sesi (menunggu bayar, atau siap dipilih jadwalnya). */
export function useUnscheduledOrders() {
  return useQuery({
    queryKey: ['schedules', 'unscheduled'],
    queryFn: async () =>
      (await api.get<UnscheduledOrder[]>('/schedules/mine/unscheduled')).data,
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

/** User memilih waktu sesi untuk pesanan Tutoring yang sudah lunas. */
export function useBookSession() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (body: {
      orderId: string
      startsAt: string
      notes?: string
    }) => (await api.post<Schedule>('/schedules/mine', body)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

/** User mengajukan waktu baru untuk sesinya. */
export function useRequestReschedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async ({
      scheduleId,
      proposedStartsAt,
      reason,
    }: {
      scheduleId: string
      proposedStartsAt: string
      reason?: string
    }) =>
      (
        await api.post<Schedule>(
          `/schedules/${scheduleId}/reschedule-requests`,
          {
            proposedStartsAt,
            reason,
          }
        )
      ).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

/** Mentor menyetujui atau menolak permintaan ganti jadwal. */
export function useReviewReschedule() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async ({
      requestId,
      action,
      note,
    }: {
      requestId: string
      action: 'approve' | 'reject'
      note?: string
    }) =>
      (
        await api.patch<Schedule>(`/reschedule-requests/${requestId}`, {
          action,
          note,
        })
      ).data,
    onSuccess: invalidate,
    onError: () => {},
  })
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

export type GoogleStatus = {
  /** Akun Google mentor sudah diatur di server (.env): link Meet dibuat otomatis. */
  connected: boolean
}

/** Status akun Google mentor untuk link Meet otomatis. */
export function useGoogleStatus() {
  return useQuery({
    queryKey: ['google', 'status'],
    queryFn: async () => (await api.get<GoogleStatus>('/google/status')).data,
  })
}

/** Jam mulai WIB yang dibuka admin untuk satu hari; weekday 1 Senin sampai 7 Minggu. */
export type AvailabilityDay = { weekday: number; times: string[] }
/** Tanggal libur mentor (WIB, yyyy-MM-dd). */
export type Closure = { date: string; note: string | null }
export type Availability = {
  days: AvailabilityDay[]
  closures: Closure[]
  defaults: AvailabilityDay[]
}

/** Jam tersedia mingguan yang diatur admin. */
export function useAvailability(enabled = true) {
  return useQuery({
    queryKey: ['schedules', 'availability'],
    queryFn: async () =>
      (await api.get<Availability>('/schedules/availability')).data,
    enabled,
  })
}

/** Simpan jam tersedia seluruh minggu dan tanggal libur sekaligus. */
export function useSaveAvailability() {
  const invalidate = useInvalidateSchedules()
  return useMutation({
    mutationFn: async (body: {
      days: AvailabilityDay[]
      closures: Closure[]
    }) => (await api.put<Availability>('/schedules/availability', body)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export type Slot = { startsAt: string; time: string; available: boolean }
export type SlotDay = { date: string; slots: Slot[] }

/**
 * Slot yang bisa dipilih user 30 hari ke depan. excludeScheduleId: sesi yang sedang
 * dipindah, agar waktunya sendiri tidak dianggap terisi.
 */
export function useSlots(excludeScheduleId?: string) {
  return useQuery({
    queryKey: ['schedules', 'slots', excludeScheduleId ?? null],
    queryFn: async () =>
      (
        await api.get<SlotDay[]>('/schedules/slots', {
          params: excludeScheduleId ? { excludeScheduleId } : undefined,
        })
      ).data,
    // slot bisa diambil orang lain kapan saja: selalu ambil yang terbaru
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}
