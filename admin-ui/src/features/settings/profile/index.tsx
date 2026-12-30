import { Skeleton } from '@/components/ui/skeleton'
import { useProfile } from './profile-api'
import { ProfileForm } from './profile-form'

export function SettingsProfile() {
  const { data: profile } = useProfile()

  return (
    <div className='h-full w-full overflow-y-auto lg:pb-12'>
      {profile ? (
        <ProfileForm profile={profile} />
      ) : (
        <div className='flex items-center gap-4 rounded-sm border bg-card p-6'>
          <Skeleton className='size-16 rounded-full' />
          <div className='space-y-2'>
            <Skeleton className='h-5 w-40' />
            <Skeleton className='h-4 w-56' />
          </div>
        </div>
      )}
    </div>
  )
}
