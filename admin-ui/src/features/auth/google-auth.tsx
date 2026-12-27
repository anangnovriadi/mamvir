import { Button } from '@/components/ui/button'

type GoogleAuthProps = {
  disabled?: boolean
}

export function GoogleAuth({ disabled }: GoogleAuthProps) {
  return (
    <>
      <div className='relative my-1 flex items-center gap-3'>
        <span className='h-px flex-1 bg-border' />
        <span className='text-xs text-muted-foreground uppercase'>atau</span>
        <span className='h-px flex-1 bg-border' />
      </div>
      <Button
        variant='outline'
        type='button'
        className='h-10 w-full'
        disabled={disabled}
      >
        <img src='/images/google.svg' alt='' className='size-[18px]' />
        Lanjutkan dengan Google
      </Button>
    </>
  )
}
