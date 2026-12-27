import axios, { AxiosError } from 'axios'
import { useAuthStore } from '@/stores/auth-store'

/** Klien backend-api. Token login otomatis ikut di setiap request. */
export const api = axios.create({
  baseURL: (
    import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
  ).replace(/\/$/, ''),
})

api.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState().auth
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

/** Pesan error dari backend (NestJS: message berupa string atau daftar string). */
export function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.message
    if (Array.isArray(message) && message.length > 0) return String(message[0])
    if (typeof message === 'string' && message.length > 0) return message
    if (!error.response) return 'Tidak dapat terhubung ke server.'
  }
  return fallback
}
