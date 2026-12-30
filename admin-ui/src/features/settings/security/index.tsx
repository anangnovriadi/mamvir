import { Skeleton } from '@/components/ui/skeleton'
import { useProfile } from '../profile/profile-api'
import { SecurityForm } from './security-form'

export function SettingsSecurity() {
  const { data: profile } = useProfile()
  return (
    <div className='h-full w-full overflow-y-auto lg:pb-12'>
      {profile ? (
        <SecurityForm profile={profile} />
      ) : (
        <Skeleton className='h-72 w-full' />
      )}
    </div>
  )
}
