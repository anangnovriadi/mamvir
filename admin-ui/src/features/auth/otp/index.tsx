import { Link } from '@tanstack/react-router'
import { AuthLayout } from '../auth-layout'
import { OtpForm } from './components/otp-form'

export function Otp() {
  return (
    <AuthLayout
      title='Verifikasi Dua Langkah'
      description='Masukkan kode yang kami kirimkan ke email Anda.'
      footer={
        <>
          Belum menerima kode?{' '}
          <Link
            to='/login'
            className='font-medium text-foreground underline underline-offset-4'
          >
            Kirim ulang
          </Link>
        </>
      }
    >
      <OtpForm />
    </AuthLayout>
  )
}
