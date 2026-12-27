import * as React from 'react'
import * as AvatarPrimitive from '@radix-ui/react-avatar'
import { cn } from '@/lib/utils'

function Avatar({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Root>) {
  return (
    <AvatarPrimitive.Root
      data-slot='avatar'
      className={cn(
        'relative flex size-8 shrink-0 overflow-hidden rounded-full',
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot='avatar-image'
      className={cn('aspect-square size-full', className)}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      data-slot='avatar-fallback'
      className={cn(
        'flex size-full items-center justify-center rounded-full bg-muted leading-none',
        className
      )}
      {...props}
    >
      {typeof children === 'string' ? (
        // inisial digambar sebagai teks SVG: tidak dibulatkan ke piksel seperti teks biasa,
        // jadi selalu presisi di tengah lingkaran berapa pun ukuran dan posisinya
        <svg aria-hidden='true' className='size-full overflow-visible'>
          <text
            x='50%'
            y='50%'
            dy='0.36em'
            textAnchor='middle'
            fill='currentColor'
            textRendering='geometricPrecision'
          >
            {children}
          </text>
        </svg>
      ) : (
        children
      )}
      {typeof children === 'string' && (
        <span className='sr-only'>{children}</span>
      )}
    </AvatarPrimitive.Fallback>
  )
}

export { Avatar, AvatarImage, AvatarFallback }
