import { type ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export function Logo({
  className,
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      id='mamvir-logo'
      src='/images/favicon_mamvir.png'
      alt='Mamvir'
      className={cn('size-6 rounded-md object-contain', className)}
      {...props}
    />
  )
}

// logo tulisan "mamvir" yang sama dengan frontend; di mode gelap dibuat putih
export function Wordmark({
  className,
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      src='/images/mamvir-wordmark@2x.png'
      srcSet='/images/mamvir-wordmark@2x.png 2x, /images/mamvir-wordmark@3x.png 3x'
      alt='Mamvir'
      width={141}
      height={20}
      className={cn('h-5 w-auto dark:brightness-0 dark:invert', className)}
      {...props}
    />
  )
}
