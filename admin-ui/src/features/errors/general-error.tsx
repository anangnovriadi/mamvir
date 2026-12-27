import { useNavigate } from '@tanstack/react-router'
import { ServerStack01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ErrorScreen } from './error-screen'

/** 500: terjadi kesalahan di aplikasi atau server. */
export function GeneralError() {
  const navigate = useNavigate()
  return (
    <ErrorScreen
      code='500'
      icon={ServerStack01Icon}
      title='Terjadi kesalahan'
      description='Mohon maaf atas ketidaknyamanannya. Coba muat ulang halaman, atau kembali ke dashboard.'
      actions={
        <>
          <Button variant='outline' onClick={() => window.location.reload()}>
            Muat Ulang
          </Button>
          <Button onClick={() => navigate({ to: '/' })}>Ke Dashboard</Button>
        </>
      }
    />
  )
}
