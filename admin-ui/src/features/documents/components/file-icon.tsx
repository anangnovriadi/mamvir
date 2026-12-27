import {
  Csv01Icon,
  Doc01Icon,
  File01Icon,
  Image01Icon,
  Pdf01Icon,
  Ppt01Icon,
  Txt01Icon,
  Xls01Icon,
  Zip01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { fileExtension } from '@/lib/files'
import { cn } from '@/lib/utils'

const ICONS: Record<string, typeof File01Icon> = {
  PDF: Pdf01Icon,
  DOC: Doc01Icon,
  DOCX: Doc01Icon,
  XLS: Xls01Icon,
  XLSX: Xls01Icon,
  CSV: Csv01Icon,
  PPT: Ppt01Icon,
  PPTX: Ppt01Icon,
  TXT: Txt01Icon,
  PNG: Image01Icon,
  JPG: Image01Icon,
  JPEG: Image01Icon,
  ZIP: Zip01Icon,
  RAR: Zip01Icon,
}

/** Ikon sesuai jenis file, dalam kotak lembut. */
export function FileIcon({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  const icon = ICONS[fileExtension(name)] ?? File01Icon
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground',
        className
      )}
    >
      <HugeiconsIcon icon={icon} className='size-[18px]' />
    </span>
  )
}
