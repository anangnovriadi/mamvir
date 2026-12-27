import googleMeetUrl from '@/assets/brand-icons/google-meet.svg'
import { cn } from '@/lib/utils'

/** Logo Google Meet (thesvg.org). Semua sesi Mamvir memakai Google Meet. */
export function GoogleMeetLogo({ className }: { className?: string }) {
  return (
    <img
      src={googleMeetUrl}
      alt=''
      aria-hidden='true'
      className={cn('size-4 shrink-0 object-contain', className)}
    />
  )
}
