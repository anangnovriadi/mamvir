import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type AuthUser, useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'

const PROFILE_KEY = ['profile']

/** Profil user yang sedang login; data awal dari sesi agar halaman langsung terisi. */
export function useProfile() {
  const user = useAuthStore((state) => state.auth.user)
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async () => (await api.get<AuthUser>('/profile')).data,
    initialData: user ?? undefined,
    initialDataUpdatedAt: 0,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.auth.setUser)
  return useMutation({
    mutationFn: async (changes: { name: string; phone: string }) =>
      (await api.patch<AuthUser>('/profile', changes)).data,
    onSuccess: (user) => {
      queryClient.setQueryData(PROFILE_KEY, user)
      // nama di header dan sidebar ikut berubah
      setUser(user)
    },
    // pesan error ditampilkan oleh form
    onError: () => {},
  })
}
