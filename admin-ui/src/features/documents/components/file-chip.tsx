import { useState } from 'react'
import { Download01Icon, ViewIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import {
  blobUrl,
  downloadDocument,
  fileExtension,
  formatBytes,
  previewKind,
} from '@/lib/files'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { type DocumentFile, useDocumentBlob } from '../data/documents-api'
import { DeletedBadge } from './deleted-badge'
import { ExpiryCountdown } from './expiry-countdown'
import { FileIcon } from './file-icon'
import { FilePreviewDialog } from './file-preview-dialog'
import { LockedBadge } from './locked-badge'

// gambar besar tidak dibuatkan thumbnail agar daftar tetap ringan
const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024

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
  const kind = previewKind(file.name)
  const canPreview = kind !== null

  // file hasil sebelum Pembayaran Akhir, atau file yang masa simpannya berakhir:
  // nama dan ukuran saja, tanpa pratinjau atau unduhan
  if (file.locked || file.deleted) {
    return (
      <div
        className={cn(
          'flex w-full max-w-xs items-center gap-3 rounded-sm border border-dashed bg-muted/30 p-2 pe-3',
          className
        )}
      >
        <FileIcon name={file.name} className='size-10 opacity-60' />
        <span className='grid min-w-0 flex-1 gap-0.5'>
          <span className='truncate text-sm font-medium'>{file.name}</span>
          <span className='text-xs text-muted-foreground'>
            {fileExtension(file.name) || 'File'} · {formatBytes(file.size)}
          </span>
        </span>
        {file.deleted ? <DeletedBadge /> : <LockedBadge />}
      </div>
    )
  }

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
      <div
        className={cn(
          'flex w-full max-w-xs items-center gap-2 rounded-sm border bg-background p-2 text-foreground transition-colors hover:border-foreground/20',
          className
        )}
      >
        <button
          type='button'
          title={canPreview ? 'Lihat' : 'Unduh'}
          onClick={canPreview ? () => setPreviewing(true) : download}
          disabled={loading}
          className='group flex min-w-0 flex-1 items-center gap-3 text-start'
        >
          {kind === 'image' && file.size <= MAX_THUMBNAIL_SIZE ? (
            <ImageThumb id={file.id} name={file.name} />
          ) : (
            <FileIcon name={file.name} className='size-10' />
          )}
          <span className='grid min-w-0 flex-1 gap-0.5'>
            <span className='truncate text-sm font-medium group-hover:underline'>
              {file.name}
            </span>
            <span className='text-xs text-muted-foreground'>
              {fileExtension(file.name) || 'File'} · {formatBytes(file.size)}
            </span>
            {file.expiresAt && (
              <ExpiryCountdown
                expiresAt={file.expiresAt}
                className='text-xs text-muted-foreground'
              />
            )}
          </span>
        </button>
        <div className='flex shrink-0 items-center gap-1'>
          {canPreview && (
            <Button
              type='button'
              variant='outline'
              size='icon'
              title='Lihat'
              className='size-8'
              onClick={() => setPreviewing(true)}
            >
              <HugeiconsIcon icon={ViewIcon} className='size-4' />
              <span className='sr-only'>Lihat</span>
            </Button>
          )}
          <Button
            type='button'
            variant='outline'
            size='icon'
            title='Unduh'
            className='size-8'
            disabled={loading}
            onClick={download}
          >
            {loading ? (
              <Spinner className='size-4' />
            ) : (
              <HugeiconsIcon icon={Download01Icon} className='size-4' />
            )}
            <span className='sr-only'>Unduh</span>
          </Button>
        </div>
      </div>
      <FilePreviewDialog
        file={previewing ? file : null}
        onClose={() => setPreviewing(false)}
      />
    </>
  )
}

/** Thumbnail kecil untuk file gambar. */
function ImageThumb({ id, name }: { id: string; name: string }) {
  const { data: blob } = useDocumentBlob(id)
  const url = blob ? blobUrl(blob) : undefined
  return url ? (
    <img
      src={url}
      alt={name}
      className='size-10 shrink-0 rounded-sm border object-cover'
    />
  ) : (
    <FileIcon name={name} className='size-10' />
  )
}
