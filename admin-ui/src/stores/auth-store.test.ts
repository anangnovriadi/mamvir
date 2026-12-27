import { clearCookies } from '@/test-utils/cookies'
import { beforeEach, describe, expect, it, vi } from 'vitest'

async function importAuthStore() {
  return import('./auth-store')
}

const sampleUser = {
  id: '8f916968-615e-45ed-bfdb-7b748475a552',
  name: 'Admin Mamvir',
  email: 'admin@mamvir.com',
  role: 'admin' as const,
  createdAt: '2026-12-27T03:32:22.849Z',
}

function session(expiresInMs: number) {
  return {
    accessToken: 'session-token',
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    user: sampleUser,
  }
}

describe('useAuthStore', () => {
  beforeEach(() => {
    clearCookies()
    vi.resetModules()
  })

  it('starts signed out when nothing is persisted', async () => {
    const { useAuthStore, isAuthenticated } = await importAuthStore()

    expect(useAuthStore.getState().auth.accessToken).toBe('')
    expect(useAuthStore.getState().auth.user).toBeNull()
    expect(isAuthenticated()).toBe(false)
  })

  it('persists the session so a new store instance reads it back', async () => {
    const { useAuthStore } = await importAuthStore()
    useAuthStore.getState().auth.setSession(session(60_000))

    vi.resetModules()
    const reloaded = await importAuthStore()

    expect(reloaded.useAuthStore.getState().auth.accessToken).toBe(
      'session-token'
    )
    expect(reloaded.useAuthStore.getState().auth.user).toEqual(sampleUser)
    expect(reloaded.isAuthenticated()).toBe(true)
  })

  it('treats an expired token as signed out', async () => {
    const { useAuthStore, isAuthenticated } = await importAuthStore()
    useAuthStore.getState().auth.setSession(session(60_000))
    useAuthStore.setState((state) => ({
      auth: { ...state.auth, expiresAt: Date.now() - 1 },
    }))

    expect(isAuthenticated()).toBe(false)
  })

  it('reset clears the session and drops persistence', async () => {
    const { useAuthStore } = await importAuthStore()
    useAuthStore.getState().auth.setSession(session(60_000))

    useAuthStore.getState().auth.reset()

    expect(useAuthStore.getState().auth.user).toBeNull()
    expect(useAuthStore.getState().auth.accessToken).toBe('')

    vi.resetModules()
    const reloaded = await importAuthStore()

    expect(reloaded.useAuthStore.getState().auth.user).toBeNull()
    expect(reloaded.isAuthenticated()).toBe(false)
  })
})
