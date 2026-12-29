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
      description='Mohon maaf atas ketidaknyamanannya. Silakan kembali ke dashboard lalu coba lagi.'
      actions={
        <Button onClick={() => navigate({ to: '/' })}>Ke Dashboard</Button>
      }
    />
  )
}
