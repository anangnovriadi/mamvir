import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { type AuthUser } from '@/stores/auth-store'
import { api } from '@/lib/api'

export type RegisteredUser = AuthUser

export type RegisteredUsersPage = {
  data: RegisteredUser[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type UserSortField = 'name' | 'email' | 'createdAt'
export type SortOrder = 'asc' | 'desc'

type Params = {
  page: number
  limit: number
  search?: string
  sortBy: UserSortField
  order: SortOrder
}

/** GET /users: user dengan role user (khusus admin). */
export function useRegisteredUsers(params: Params) {
  return useQuery({
    queryKey: ['users', 'registered', params],
    queryFn: async () => {
      const { data } = await api.get<RegisteredUsersPage>('/users', {
        params: { ...params, search: params.search || undefined },
      })
      return data
    },
    // data halaman sebelumnya tetap tampil selama halaman berikutnya dimuat
    placeholderData: keepPreviousData,
  })
}
