import { useNavigate } from '@tanstack/react-router'
import { SquareLock02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ErrorScreen } from './error-screen'

/** 401: belum masuk atau sesi berakhir. */
export function UnauthorisedError() {
  const navigate = useNavigate()
  return (
    <ErrorScreen
      code='401'
      icon={SquareLock02Icon}
      title='Silakan masuk terlebih dahulu'
      description='Anda belum masuk atau sesi Anda telah berakhir.'
      actions={
        <Button onClick={() => navigate({ to: '/login' })}>Masuk</Button>
      }
    />
  )
}
