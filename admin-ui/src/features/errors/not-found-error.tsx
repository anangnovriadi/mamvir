import { useNavigate, useRouter } from '@tanstack/react-router'
import { FileRemoveIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ErrorScreen } from './error-screen'

/** 404: halaman tidak ada. */
export function NotFoundError() {
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <ErrorScreen
      code='404'
      icon={FileRemoveIcon}
      title='Halaman tidak ditemukan'
      description='Halaman yang Anda cari tidak ada atau sudah dipindahkan.'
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
