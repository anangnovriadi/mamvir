import { useEffect } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Logout otomatis tepat saat token kedaluwarsa (12 jam setelah login).
 * Dicek juga saat tab kembali aktif, karena timer bisa tertunda saat
 * laptop tidur atau tab di latar belakang.
 */
export function useSessionExpiry() {
  const expiresAt = useAuthStore((state) => state.auth.expiresAt)
  const reset = useAuthStore((state) => state.auth.reset)
  const navigate = useNavigate()
  const href = useRouterState({ select: (s) => s.location.href })

  useEffect(() => {
    if (expiresAt === null) return

    const expire = () => {
      reset()
      toast.error('Sesi Anda telah berakhir. Silakan masuk kembali.')
      navigate({ to: '/login', search: { redirect: href }, replace: true })
    }

    const check = () => {
      if (Date.now() >= expiresAt) expire()
    }

    const timer = window.setTimeout(expire, Math.max(0, expiresAt - Date.now()))
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [expiresAt, reset, navigate, href])
}
