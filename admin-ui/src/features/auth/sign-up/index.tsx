import { AuthLayout } from '../auth-layout'
import { SignUpForm } from './components/sign-up-form'

export function SignUp() {
  return (
    <AuthLayout
      tab='sign-up'
      title='Buat Akun Baru'
      description='Daftar untuk mulai memakai dashboard.'
    >
      <SignUpForm />
    </AuthLayout>
  )
}
