import { create } from 'zustand'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

const SESSION_COOKIE = 'mamvir_session'

export type UserRole = 'admin' | 'user'

export interface AuthUser {
  id: string
  name: string
  email: string
  /** Nomor WhatsApp (62xxx), null bila belum diisi. */
  phone?: string | null
  role: UserRole
  /** False untuk akun Google yang belum membuat password. */
  hasPassword?: boolean
  createdAt: string
}

/** Hasil login atau register dari backend-api. */
export interface AuthSession {
  accessToken: string
  /** Waktu token kedaluwarsa (ISO, UTC). */
  expiresAt: string
  user: AuthUser
}

interface AuthState {
  auth: {
    user: AuthUser | null
    accessToken: string
    expiresAt: number | null
    setSession: (session: AuthSession) => void
    /** Perbarui data user (mis. setelah edit profil) tanpa mengubah token. */
    setUser: (user: AuthUser) => void
    reset: () => void
  }
}

function readSession(): AuthSession | null {
  const raw = getCookie(SESSION_COOKIE)
  if (!raw) return null
  try {
    const session = JSON.parse(decodeURIComponent(raw)) as AuthSession
    return Date.parse(session.expiresAt) > Date.now() ? session : null
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthState>()((set) => {
  const initial = readSession()
  return {
    auth: {
      user: initial?.user ?? null,
      accessToken: initial?.accessToken ?? '',
      expiresAt: initial ? Date.parse(initial.expiresAt) : null,
      setSession: (session) => {
        const expiresAt = Date.parse(session.expiresAt)
        // cookie ikut habis bersamaan dengan token
        const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
        setCookie(
          SESSION_COOKIE,
          encodeURIComponent(JSON.stringify(session)),
          maxAge
        )
        set((state) => ({
          ...state,
          auth: {
            ...state.auth,
            user: session.user,
            accessToken: session.accessToken,
            expiresAt,
          },
        }))
      },
      setUser: (user) => {
        const { accessToken, expiresAt } = useAuthStore.getState().auth
        if (!accessToken || expiresAt === null) return
        useAuthStore.getState().auth.setSession({
          accessToken,
          expiresAt: new Date(expiresAt).toISOString(),
          user,
        })
      },
      reset: () => {
        removeCookie(SESSION_COOKIE)
        set((state) => ({
          ...state,
          auth: { ...state.auth, user: null, accessToken: '', expiresAt: null },
        }))
      },
    },
  }
})

/** Login dan token belum kedaluwarsa. */
export function isAuthenticated() {
  const { accessToken, expiresAt } = useAuthStore.getState().auth
  return Boolean(accessToken) && expiresAt !== null && expiresAt > Date.now()
}
