import { useState } from 'react'
import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/** Salin link Meet, juga untuk sesi yang sudah lewat. */
export function CopyLinkButton({ link }: { link: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success('Link Meet disalin.')
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('Gagal menyalin link.')
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant='outline'
          size='icon'
          className='size-7 bg-background text-muted-foreground hover:text-foreground'
          onClick={copy}
        >
          <HugeiconsIcon
            icon={copied ? Tick02Icon : Copy01Icon}
            className='size-3.5'
          />
          <span className='sr-only'>Salin link</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>Salin link</TooltipContent>
    </Tooltip>
  )
}
