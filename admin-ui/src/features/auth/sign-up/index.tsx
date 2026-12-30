import { useSearch } from '@tanstack/react-router'
import { AuthLayout } from '../auth-layout'
import { SignUpForm } from './components/sign-up-form'

export function SignUp() {
  const { redirect } = useSearch({ from: '/(auth)/register' })
  return (
    <AuthLayout tab='sign-up' title='Buat Akun Baru'>
      <SignUpForm redirectTo={redirect} />
    </AuthLayout>
  )
}
