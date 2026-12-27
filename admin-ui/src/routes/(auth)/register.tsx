import { createFileRoute, redirect } from '@tanstack/react-router'
import { isAuthenticated } from '@/stores/auth-store'
import { SignUp } from '@/features/auth/sign-up'

export const Route = createFileRoute('/(auth)/register')({
  // sudah login: tidak perlu ke halaman register lagi
  beforeLoad: () => {
    if (isAuthenticated()) throw redirect({ to: '/', replace: true })
  },
  component: SignUp,
})
