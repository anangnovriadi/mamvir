import { useNavigate, useRouter } from '@tanstack/react-router'
import { UserRemove01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ErrorScreen } from './error-screen'

/** 403: role tidak berhak membuka halaman ini. */
export function ForbiddenError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <ErrorScreen
      code='403'
      icon={UserRemove01Icon}
      title='Anda tidak memiliki akses'
      description='Halaman ini hanya bisa dibuka oleh peran tertentu. Hubungi admin jika Anda merasa ini sebuah kesalahan.'
      actions={
        <>
          <Button variant='outline' onClick={() => history.go(-1)}>
            Kembali
          </Button>
          <Button onClick={() => navigate({ to: '/' })}>Ke Dashboard</Button>
        </>
      }
    />
  )
}
