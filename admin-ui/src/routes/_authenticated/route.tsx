import { createFileRoute, redirect } from '@tanstack/react-router'
import { isAuthenticated, useAuthStore } from '@/stores/auth-store'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/_authenticated')({
  // belum login atau token sudah kedaluwarsa: ke halaman login
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) {
      useAuthStore.getState().auth.reset()
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  component: AuthenticatedLayout,
})
