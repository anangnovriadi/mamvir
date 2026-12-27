import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'

export type TaskStatus = 'todo' | 'in_progress' | 'done'

export type Task = {
  id: string
  title: string
  status: TaskStatus
  /** YYYY-MM-DD */
  dueDate: string | null
  completedAt: string | null
  order: { id: string; code: string; serviceName: string }
  customer: { id: string; name: string }
  createdAt: string
}

export type TasksPage = {
  data: Task[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type TasksSummary = { todo: number; inProgress: number; done: number }

export type PaidOrder = {
  id: string
  code: string
  serviceName: string
  customerName: string
}

export type TaskSortField = 'title' | 'customer' | 'dueDate' | 'status'

export type TasksQuery = {
  page: number
  limit: number
  status?: TaskStatus
  search?: string
  sortBy?: TaskSortField
  order?: 'asc' | 'desc'
}

export function useTasks(query: TasksQuery) {
  return useQuery({
    queryKey: ['tasks', 'list', query],
    queryFn: async () =>
      (
        await api.get<TasksPage>('/tasks', {
          params: { ...query, search: query.search || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

export function useTasksSummary() {
  return useQuery({
    queryKey: ['tasks', 'summary'],
    queryFn: async () => (await api.get<TasksSummary>('/tasks/summary')).data,
  })
}

/** Pesanan lunas yang masih berjalan, untuk pilihan saat menambah tugas. */
export function usePaidOrders(enabled: boolean) {
  return useQuery({
    queryKey: ['tasks', 'orders'],
    queryFn: async () => (await api.get<PaidOrder[]>('/tasks/orders')).data,
    enabled,
  })
}

function useInvalidateTasks() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['tasks'] })
}

export function useCreateTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async (body: {
      orderId: string
      title: string
      dueDate: string | null
    }) => (await api.post<Task>('/tasks', body)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export function useUpdateTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async ({
      id,
      ...changes
    }: {
      id: string
      title?: string
      status?: TaskStatus
      dueDate?: string | null
    }) => (await api.patch<Task>(`/tasks/${id}`, changes)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export function useDeleteTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/tasks/${id}`)
    },
    onSuccess: invalidate,
    onError: () => {},
  })
}
