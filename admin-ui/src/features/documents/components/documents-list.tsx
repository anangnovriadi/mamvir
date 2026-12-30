import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  Cancel01Icon,
  Download01Icon,
  ViewIcon,
  Folder01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { getApiErrorMessage } from '@/lib/api'
import {
  downloadDocument,
  fileExtension,
  formatBytes,
  previewKind,
} from '@/lib/files'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { PaginationBar } from '@/components/pagination-bar'
import { SortableHead, type SortOrder } from '@/components/sortable-head'
import {
  type DocumentItem,
  type DocumentSortField,
  type DocumentSource,
  useDocuments,
} from '../data/documents-api'
import { SOURCE_LABELS } from '../data/labels'
import { DeletedBadge } from './deleted-badge'
import { ExpiryCountdown } from './expiry-countdown'
import { FileIcon } from './file-icon'
import { FilePreviewDialog } from './file-preview-dialog'
import { LockedBadge } from './locked-badge'

export type DocumentsListState = {
  page: number
  pageSize: number
  search: string
  source?: DocumentSource
  sortBy?: DocumentSortField
  order?: SortOrder
}

type Props = DocumentsListState & {
  onChange: (next: Partial<DocumentsListState>) => void
}

export function DocumentsList({
  page,
  pageSize,
  search,
  source,
  sortBy,
  order,
  onChange,
}: Props) {
  const [keyword, setKeyword] = useState(search)
  const [downloading, setDownloading] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState<DocumentItem | null>(null)
  const me = useAuthStore((state) => state.auth.user)
  const isAdmin = me?.role === 'admin'
  const detailPath = isAdmin ? '/orders/$orderId' : '/my-services/$orderId'

  // cari setelah berhenti mengetik, dan kembali ke halaman pertama
  useEffect(() => {
    const value = keyword.trim()
    if (value === search) return
    const timer = setTimeout(() => onChange({ search: value, page: 1 }), 400)
    return () => clearTimeout(timer)
  }, [keyword, search, onChange])

  const { data, isLoading, isError, isFetching, refetch } = useDocuments({
    page,
    limit: pageSize,
    source,
    search,
    sortBy,
    order: sortBy ? order : undefined,
  })
  const sortProps = {
    sort: { sortBy, order },
    onSort: (field: DocumentSortField, next: SortOrder) =>
      onChange({ sortBy: field, order: next, page: 1 }),
  }
  const documents = data?.data ?? []
  const total = data?.meta.total ?? 0
  const filtered = Boolean(search || source)

  const tabs: { value?: DocumentSource; label: string }[] = [
    { label: 'Semua' },
    { value: 'order_attachment', label: SOURCE_LABELS.order_attachment },
    { value: 'discussion', label: SOURCE_LABELS.discussion },
    { value: 'deliverable', label: SOURCE_LABELS.deliverable },
  ]

  async function download(document: DocumentItem) {
    setDownloading(document.id)
    try {
      await downloadDocument(document.id, document.name)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengunduh file.'))
    } finally {
      setDownloading(null)
    }
  }

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='m-3 grid grid-cols-2 gap-1 rounded-md bg-muted p-1 sm:m-0 sm:flex sm:flex-wrap sm:rounded-none sm:border-b sm:bg-transparent sm:px-4 sm:py-3'>
        {tabs.map((tab) => {
          const active = source === tab.value
          return (
            <Button
              key={tab.label}
              variant='ghost'
              size='sm'
              aria-pressed={active}
              onClick={() => onChange({ source: tab.value, page: 1 })}
              className={cn(
                'font-normal text-muted-foreground',
                active &&
                  'bg-background font-medium text-foreground shadow-xs hover:bg-background sm:bg-muted sm:shadow-none sm:hover:bg-muted'
              )}
            >
              {tab.label}
            </Button>
          )
        })}
      </div>

      <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3'>
        <div className='relative w-full sm:max-w-80'>
          <HugeiconsIcon
            icon={Search01Icon}
            className='pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            placeholder={
              isAdmin
                ? 'Cari nama file, user, atau kode'
                : 'Cari nama file atau kode'
            }
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setKeyword('')}
            className='h-9 bg-background ps-9 pe-9 shadow-none [&::-webkit-search-cancel-button]:hidden'
          />
          {keyword && (
            <button
              type='button'
              onClick={() => setKeyword('')}
              className='absolute inset-e-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground'
            >
              <HugeiconsIcon icon={Cancel01Icon} className='size-3.5' />
              <span className='sr-only'>Hapus pencarian</span>
            </button>
          )}
        </div>
        {isFetching && !isLoading && (
          <Spinner className='size-4 text-muted-foreground' />
        )}
        {data && total > 0 && (
          <p className='ms-auto hidden text-sm text-muted-foreground sm:block'>
            {`${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} dari ${total} file`}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className='divide-y'>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className='flex items-center gap-4 px-4 py-4'>
              <Skeleton className='size-9 rounded-sm' />
              <div className='flex-1 space-y-2'>
                <Skeleton className='h-4 w-56' />
                <Skeleton className='h-3 w-24' />
              </div>
              <Skeleton className='h-4 w-16' />
            </div>
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
          <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <HugeiconsIcon icon={Folder01Icon} className='size-5' />
          </div>
          <p className='font-medium'>
            {isError
              ? 'Gagal memuat dokumen'
              : filtered
                ? 'Tidak ada file yang cocok'
                : 'Belum ada dokumen'}
          </p>
          <p className='max-w-sm text-sm text-muted-foreground'>
            {isError
              ? 'Periksa koneksi ke server, lalu coba lagi.'
              : filtered
                ? 'Ubah kata kunci atau filter sumber.'
                : isAdmin
                  ? 'File yang dilampirkan saat memesan atau dikirim lewat diskusi akan muncul di sini.'
                  : 'Lampiran pesanan Anda dan file dari admin di diskusi akan muncul di sini.'}
          </p>
          {isError && (
            <Button
              variant='outline'
              size='sm'
              className='mt-1'
              onClick={() => refetch()}
            >
              Coba Lagi
            </Button>
          )}
        </div>
      ) : (
        <div
          className={cn(
            'transition-opacity',
            isFetching && !isLoading && 'opacity-60'
          )}
        >
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <SortableHead
                  field='name'
                  title='File'
                  className='ps-4'
                  {...sortProps}
                />
                <SortableHead
                  field='uploader'
                  title='Pengunggah'
                  className='hidden md:table-cell'
                  {...sortProps}
                />
                <SortableHead
                  field='source'
                  title='Sumber'
                  className='hidden sm:table-cell'
                  {...sortProps}
                />
                {/* ukuran dan tanggal unggah cukup ditampilkan, tanpa urutan */}
                <TableHead className='hidden h-11 bg-muted/40 text-end font-medium sm:table-cell'>
                  Ukuran
                </TableHead>
                <TableHead className='hidden h-11 bg-muted/40 font-medium lg:table-cell'>
                  Diunggah
                </TableHead>
                <TableHead className='h-11 w-14 bg-muted/40 pe-4'>
                  <span className='sr-only'>Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((document) => (
                <TableRow key={document.id}>
                  <TableCell className='py-3 ps-4'>
                    <div className='flex items-center gap-3'>
                      <FileIcon name={document.name} />
                      <div className='min-w-0'>
                        <button
                          type='button'
                          disabled={document.locked || document.deleted}
                          onClick={() => setPreviewing(document)}
                          className='block max-w-48 truncate text-start font-medium enabled:hover:underline disabled:cursor-default sm:max-w-64'
                        >
                          {document.name}
                        </button>
                        <div className='text-xs text-muted-foreground'>
                          {fileExtension(document.name) || 'File'}
                          <span className='sm:hidden'>
                            {' · '}
                            {formatBytes(document.size)}
                          </span>
                          {document.expiresAt && !document.deleted && (
                            <>
                              {' · '}
                              <ExpiryCountdown expiresAt={document.expiresAt} />
                            </>
                          )}
                        </div>
                        {/* HP: sumber dan kode pesanan di bawah nama, kolomnya disembunyikan */}
                        <div className='mt-1 flex items-center gap-2 sm:hidden'>
                          <Link
                            to={detailPath}
                            params={{ orderId: document.order.id }}
                            className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground'
                          >
                            {document.order.code}
                          </Link>
                          <span className='truncate text-xs text-muted-foreground'>
                            {SOURCE_LABELS[document.source]}
                          </span>
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className='hidden py-3 md:table-cell'>
                    <div className='font-medium'>
                      {document.uploader.id === me?.id
                        ? 'Anda'
                        : document.uploader.name}
                    </div>
                    <div className='text-xs text-muted-foreground'>
                      {document.uploader.role === 'admin' ? 'Admin' : 'User'}
                    </div>
                  </TableCell>
                  <TableCell className='hidden py-3 sm:table-cell'>
                    <div className='text-sm'>
                      {SOURCE_LABELS[document.source]}
                    </div>
                    <div className='mt-1 flex items-center gap-2'>
                      <Link
                        to={detailPath}
                        params={{ orderId: document.order.id }}
                        className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground'
                      >
                        {document.order.code}
                      </Link>
                      <span className='truncate text-xs text-muted-foreground'>
                        {document.order.serviceName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className='hidden py-3 text-end whitespace-nowrap tabular-nums sm:table-cell'>
                    {formatBytes(document.size)}
                  </TableCell>
                  <TableCell className='hidden py-3 whitespace-nowrap text-muted-foreground lg:table-cell'>
                    {format(new Date(document.createdAt), 'd MMM yyyy, HH:mm', {
                      locale: localeId,
                    })}
                  </TableCell>
                  <TableCell className='py-3 pe-4'>
                    <div className='flex justify-end gap-1'>
                      {document.deleted ? (
                        <DeletedBadge />
                      ) : document.locked ? (
                        <LockedBadge />
                      ) : (
                        <>
                          {previewKind(document.name) && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  className='size-8'
                                  onClick={() => setPreviewing(document)}
                                >
                                  <HugeiconsIcon
                                    icon={ViewIcon}
                                    className='size-4'
                                  />
                                  <span className='sr-only'>Pratinjau</span>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Pratinjau</TooltipContent>
                            </Tooltip>
                          )}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant='ghost'
                                size='icon'
                                className='size-8'
                                disabled={downloading === document.id}
                                onClick={() => download(document)}
                              >
                                {downloading === document.id ? (
                                  <Spinner className='size-4' />
                                ) : (
                                  <HugeiconsIcon
                                    icon={Download01Icon}
                                    className='size-4'
                                  />
                                )}
                                <span className='sr-only'>Unduh</span>
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Unduh</TooltipContent>
                          </Tooltip>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {total > 0 && data && (
        <PaginationBar
          page={page}
          pageCount={Math.max(1, data.meta.totalPages)}
          pageSize={pageSize}
          onPageChange={(next) => onChange({ page: next })}
          onPageSizeChange={(size) => onChange({ pageSize: size, page: 1 })}
        />
      )}
      <FilePreviewDialog
        file={previewing}
        onClose={() => setPreviewing(null)}
      />
    </div>
  )
}
