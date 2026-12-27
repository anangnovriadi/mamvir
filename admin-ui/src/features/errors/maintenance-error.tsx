import { ConstructionIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ErrorScreen } from './error-screen'

/** 503: sedang pemeliharaan. */
export function MaintenanceError() {
  return (
    <ErrorScreen
      code='503'
      icon={ConstructionIcon}
      title='Sedang pemeliharaan'
      description='Dashboard sedang diperbarui. Silakan coba lagi beberapa saat lagi.'
      actions={
        <Button variant='outline' onClick={() => window.location.reload()}>
          Coba Lagi
        </Button>
      }
    />
  )
}
