import { Link } from '@tanstack/react-router'
import { AuthLayout } from '../auth-layout'
import { ForgotPasswordForm } from './components/forgot-password-form'

export function ForgotPassword() {
  return (
    <AuthLayout
      title='Lupa Kata Sandi'
      description='Kami kirim tautan atur ulang ke email Anda.'
      footer={
        <>
          Sudah ingat kata sandi?{' '}
          <Link
            to='/login'
            className='font-medium text-foreground underline underline-offset-4'
          >
            Masuk
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  )
}
