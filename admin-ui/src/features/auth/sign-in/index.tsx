import { useSearch } from '@tanstack/react-router'
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { redirect } = useSearch({ from: '/(auth)/login' })

  return (
    <AuthLayout
      tab='sign-in'
      title='Selamat Datang Kembali'
      description='Masuk untuk melanjutkan ke dashboard.'
    >
      <UserAuthForm redirectTo={redirect} />
    </AuthLayout>
  )
}
