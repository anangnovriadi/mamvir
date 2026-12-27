import { MailAdd01Icon, UserAdd01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { useUsers } from './users-provider'

export function UsersPrimaryButtons() {
  const { setOpen } = useUsers()
  return (
    <div className='flex gap-2'>
      <Button
        variant='outline'
        className='space-x-1'
        onClick={() => setOpen('invite')}
      >
        <span>Undang Pengguna</span>{' '}
        <HugeiconsIcon icon={MailAdd01Icon} size={18} />
      </Button>
      <Button className='space-x-1' onClick={() => setOpen('add')}>
        <span>Tambah Pengguna</span>{' '}
        <HugeiconsIcon icon={UserAdd01Icon} size={18} />
      </Button>
    </div>
  )
}
