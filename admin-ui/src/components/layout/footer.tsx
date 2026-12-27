import { cn } from '@/lib/utils'

type FooterProps = React.ComponentProps<'footer'>

export function Footer({ className, ...props }: FooterProps) {
  return (
    <footer
      className={cn(
        'mt-auto shrink-0 border-t px-4 py-2.5 text-center text-[13px] text-muted-foreground',
        className
      )}
      {...props}
    >
      &copy; {new Date().getFullYear()} Mamvir. All rights reserved.
    </footer>
  )
}
