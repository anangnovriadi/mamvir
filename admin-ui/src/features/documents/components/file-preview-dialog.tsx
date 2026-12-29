import { useEffect, useState } from 'react'
import { Cancel01Icon, Download01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import {
  blobUrl,
  fetchDocumentBlob,
  fileExtension,
  formatBytes,
  noPreviewReason,
  previewKind,
  saveBlob,
} from '@/lib/files'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { useDocumentBlob } from '../data/documents-api'
import { FileIcon } from './file-icon'
import {
  CsvView,
  DocxView,
  PdfView,
  SheetView,
  SlidesView,
  TextView,
  ZipView,
} from './file-preview-views'

export type PreviewFile = { id: string; name: string; size: number }

type Props = { file: PreviewFile | null; onClose: () => void }

/** Pratinjau gambar, PDF, Word, Excel, PowerPoint, CSV, TXT, dan ZIP tanpa harus mengunduh dulu. */
export function FilePreviewDialog({ file, onClose }: Props) {
  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onClose()}>
      {file && <PreviewContent key={file.id} file={file} />}
    </Dialog>
  )
}

function PreviewContent({ file }: { file: PreviewFile }) {
  const kind = previewKind(file.name)
  const query = useDocumentBlob(file.id, Boolean(kind))
  const blob = query.data ?? null
  const [viewError, setError] = useState<string | null>(null)
  const error =
    viewError ??
    (query.error ? getApiErrorMessage(query.error, 'Gagal memuat file.') : null)
  // viewer PDF dan slide salah mengukur lebar jika dimuat saat dialog masih beranimasi
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 250)
    return () => clearTimeout(timer)
  }, [])

  const [downloading, setDownloading] = useState(false)

  async function download() {
    setDownloading(true)
    try {
      saveBlob(blob ?? (await fetchDocumentBlob(file.id)), file.name)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal mengunduh file.'))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <DialogContent
      showCloseButton={false}
      // jangan langsung menyorot tombol tutup saat dialog terbuka
      onOpenAutoFocus={(event) => event.preventDefault()}
      className='flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl'
    >
      <DialogHeader className='flex-row items-center gap-3 border-b px-5 py-3 text-start'>
        <FileIcon name={file.name} />
        <div className='min-w-0 flex-1'>
          <DialogTitle className='truncate text-base'>{file.name}</DialogTitle>
          <DialogDescription className='text-xs'>
            {fileExtension(file.name) || 'File'} · {formatBytes(file.size)}
          </DialogDescription>
        </div>
        <DialogClose className='rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden'>
          <HugeiconsIcon icon={Cancel01Icon} className='size-4' />
          <span className='sr-only'>Tutup</span>
        </DialogClose>
      </DialogHeader>

      <div className='flex h-[72dvh] min-h-0 flex-col bg-muted/40'>
        {!kind ? (
          <Message
            title='Pratinjau tidak tersedia'
            desc={noPreviewReason(file.name)}
            onDownload={download}
            downloading={downloading}
          />
        ) : error ? (
          <Message
            title='Gagal menampilkan file'
            desc={error}
            onDownload={download}
            downloading={downloading}
          />
        ) : !blob || !settled ? (
          <div className='flex flex-1 items-center justify-center'>
            <Spinner className='size-5 text-muted-foreground' />
          </div>
        ) : kind === 'image' ? (
          <ImageView blob={blob} name={file.name} />
        ) : kind === 'pdf' ? (
          <PdfView blob={blob} name={file.name} />
        ) : kind === 'table' ? (
          <CsvView blob={blob} />
        ) : kind === 'text' ? (
          <TextView blob={blob} />
        ) : kind === 'docx' ? (
          <DocxView blob={blob} onError={setError} />
        ) : kind === 'sheet' ? (
          <SheetView blob={blob} onError={setError} />
        ) : kind === 'slides' ? (
          <SlidesView blob={blob} onError={setError} />
        ) : (
          <ZipView blob={blob} onError={setError} />
        )}
      </div>
    </DialogContent>
  )
}

function ImageView({ blob, name }: { blob: Blob; name: string }) {
  const url = blobUrl(blob)
  return (
    <div className='flex min-h-0 flex-1 items-center justify-center p-4'>
      <img
        src={url}
        alt={name}
        className='max-h-full max-w-full rounded-sm object-contain shadow-xs'
      />
    </div>
  )
}

function Message({
  title,
  desc,
  onDownload,
  downloading,
}: {
  title: string
  desc: string
  onDownload?: () => void
  downloading?: boolean
}) {
  return (
    <div className='flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center'>
      <p className='font-medium'>{title}</p>
      <p className='max-w-sm text-sm text-muted-foreground'>{desc}</p>
      {onDownload && (
        <Button
          size='sm'
          className='mt-1'
          loading={downloading}
          onClick={onDownload}
        >
          <HugeiconsIcon icon={Download01Icon} className='size-4' />
          Unduh File
        </Button>
      )}
    </div>
  )
}
