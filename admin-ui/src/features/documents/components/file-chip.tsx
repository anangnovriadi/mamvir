import { useState } from 'react'
import { Download01Icon, ViewIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { downloadDocument, formatBytes, previewKind } from '@/lib/files'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/spinner'
import { type DocumentFile } from '../data/documents-api'
import { FileIcon } from './file-icon'
import { FilePreviewDialog } from './file-preview-dialog'

/** File di diskusi dan detail pesanan: klik untuk pratinjau, atau unduh jika tidak bisa dipratinjau. */
export function FileChip({
  file,
  className,
}: {
  file: DocumentFile
  className?: string
}) {
  const [loading, setLoading] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const canPreview = previewKind(file.name) !== null

  async function download() {
    setLoading(true)
    try {
      await downloadDocument(file.id, file.name)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengunduh file.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type='button'
        onClick={canPreview ? () => setPreviewing(true) : download}
        disabled={loading}
        className={cn(
          'flex w-full max-w-xs items-center gap-3 rounded-sm border bg-background p-2 text-start text-foreground transition-colors hover:bg-muted/60',
          className
        )}
      >
        <FileIcon name={file.name} />
        <span className='grid min-w-0 flex-1'>
          <span className='truncate text-sm font-medium'>{file.name}</span>
          <span className='text-xs text-muted-foreground'>
            {formatBytes(file.size)}
          </span>
        </span>
        {loading ? (
          <Spinner className='size-4 text-muted-foreground' />
        ) : (
          <HugeiconsIcon
            icon={canPreview ? ViewIcon : Download01Icon}
            className='size-4 text-muted-foreground'
          />
        )}
      </button>
      <FilePreviewDialog
        file={previewing ? file : null}
        onClose={() => setPreviewing(false)}
      />
    </>
  )
}
