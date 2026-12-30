import { useEffect, useRef, useState } from 'react'
import { format, isSameDay, isToday, isYesterday } from 'date-fns'
import {
  Attachment01Icon,
  BubbleChatIcon,
  Cancel01Icon,
  SentIcon,
  SquareLock01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { getApiErrorMessage } from '@/lib/api'
import { ACCEPTED_FILES, MAX_FILE_SIZE, formatBytes } from '@/lib/files'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { FileChip } from '@/features/documents/components/file-chip'
import { FileIcon } from '@/features/documents/components/file-icon'
import {
  type OrderMessage,
  useOrderMessages,
  useSendFile,
  useSendMessage,
} from '../data/orders-api'

function dayLabel(date: Date) {
  if (isToday(date)) return 'Hari ini'
  if (isYesterday(date)) return 'Kemarin'
  return format(date, 'd MMMM yyyy', { locale: localeId })
}

type Props = {
  orderId: string
  closed: boolean
  /** Diskusi terkunci (mis. tagihan belum lunas): isi pengganti kotak tulis pesan. */
  lockedNotice?: React.ReactNode
  /** Lawan bicara yang tampil di kepala diskusi. */
  contact: { name: string; subtitle: string; initials: string; code: string }
}

/** Diskusi pesanan antara mahasiswa dan tim Mamvir (admin). */
export function OrderChat({ orderId, closed, lockedNotice, contact }: Props) {
  const me = useAuthStore((state) => state.auth.user)
  const { data: messages, isLoading } = useOrderMessages(orderId)
  const sendMessage = useSendMessage(orderId)
  const sendFile = useSendFile(orderId)
  const fileInput = useRef<HTMLInputElement>(null)
  const [body, setBody] = useState('')
  // file yang dipilih menunggu dikirim bersama pesan (Enter atau tombol kirim)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const sending = sendMessage.isPending || sendFile.isPending
  const canSend = (!!body.trim() || !!pendingFile) && !sending
  const bottomRef = useRef<HTMLDivElement>(null)

  // gulir ke pesan terbaru saat ada pesan baru
  const count = messages?.length ?? 0
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [count])

  async function send() {
    const text = body.trim()
    if ((!text && !pendingFile) || sending) return
    try {
      if (pendingFile) {
        await sendFile.mutateAsync({ file: pendingFile, body: text })
        setPendingFile(null)
      } else {
        await sendMessage.mutateAsync(text)
      }
      setBody('')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Pesan gagal dikirim.'))
    }
  }

  function attach(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > MAX_FILE_SIZE) {
      toast.error('Ukuran file maksimal 10 MB.')
      return
    }
    setPendingFile(file)
  }

  // mahasiswa melihat semua balasan tim sebagai Admin Mamvir; sesama admin melihat nama aslinya
  const senderLabel = (message: OrderMessage) => {
    if (message.sender.role !== 'admin') return message.sender.name
    return me?.role === 'admin'
      ? `${message.sender.name} · Admin`
      : 'Admin Mamvir'
  }

  return (
    <div className='flex h-[min(32rem,70dvh)] flex-col overflow-hidden rounded-sm border bg-card lg:h-full lg:min-h-0'>
      {/* lawan bicara: user (untuk admin) atau Admin Mamvir (untuk user) */}
      <div className='flex items-center gap-3 border-b bg-muted/50 px-4 py-3'>
        <Avatar className='size-9'>
          <AvatarFallback className='bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-zinc-700 dark:text-zinc-100'>
            {contact.initials}
          </AvatarFallback>
        </Avatar>
        <div className='min-w-0 flex-1'>
          <h2 className='truncate text-sm font-semibold'>{contact.name}</h2>
          <div className='mt-0.5 flex min-w-0 items-center gap-2'>
            <span className='truncate text-xs text-muted-foreground'>
              {contact.subtitle}
            </span>
            <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground'>
              {contact.code}
            </span>
          </div>
        </div>
        <span className='hidden items-center gap-1.5 rounded-sm border border-sky-200 bg-sky-50 px-2 py-1 text-xs font-medium text-sky-800 sm:inline-flex dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200'>
          <HugeiconsIcon icon={BubbleChatIcon} className='size-3.5' />
          Diskusi pesanan
        </span>
      </div>

      <div className='flex-1 overflow-y-auto px-4 py-4'>
        {isLoading ? (
          <div className='space-y-3'>
            <Skeleton className='h-14 w-2/3' />
            <Skeleton className='ms-auto h-10 w-1/2' />
          </div>
        ) : count === 0 ? (
          <div className='flex h-full flex-col items-center justify-center gap-1 py-10 text-center'>
            {lockedNotice && (
              <span className='mb-2 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={SquareLock01Icon} className='size-5' />
              </span>
            )}
            <p className='text-sm font-medium'>
              {lockedNotice ? 'Diskusi belum dibuka' : 'Belum ada pesan'}
            </p>
            <p className='max-w-xs text-sm text-muted-foreground'>
              {lockedNotice
                ? me?.role === 'admin'
                  ? 'Diskusi terbuka setelah user melunasi tagihan.'
                  : 'Setelah tagihan dibayar, Anda bisa berdiskusi dan mengirim file kepada admin di sini.'
                : me?.role === 'admin'
                  ? 'Sapa user untuk memulai pengerjaan.'
                  : 'Ceritakan kebutuhan Anda, admin akan membalas di sini.'}
            </p>
          </div>
        ) : (
          <div className='space-y-3'>
            {messages!.map((message, index) => {
              const mine = message.sender.id === me?.id
              const date = new Date(message.createdAt)
              const prev = messages![index - 1]
              const newDay = !prev || !isSameDay(new Date(prev.createdAt), date)
              return (
                <div key={message.id}>
                  {newDay && (
                    <div className='my-4 flex items-center gap-3 text-xs text-muted-foreground'>
                      <span className='h-px flex-1 bg-border' />
                      {dayLabel(date)}
                      <span className='h-px flex-1 bg-border' />
                    </div>
                  )}
                  <div
                    className={cn(
                      'flex flex-col gap-1',
                      mine ? 'items-end' : 'items-start'
                    )}
                  >
                    {!mine && (
                      <span className='px-1 text-xs text-muted-foreground'>
                        {senderLabel(message)}
                      </span>
                    )}
                    {message.body && (
                      <div
                        className={cn(
                          'max-w-[85%] rounded-sm px-3 py-2 text-sm break-words whitespace-pre-wrap sm:max-w-[70%]',
                          mine
                            ? 'bg-sky-100 text-sky-950 dark:bg-sky-900 dark:text-sky-50'
                            : 'bg-muted text-foreground'
                        )}
                      >
                        {message.body}
                      </div>
                    )}
                    {message.attachments.map((file) => (
                      <FileChip
                        key={file.id}
                        file={file}
                        className={cn(
                          mine &&
                            'border-sky-200 bg-sky-50 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950 dark:hover:bg-sky-900'
                        )}
                      />
                    ))}
                    <span className='px-1 text-[11px] text-muted-foreground'>
                      {format(date, 'HH:mm')}
                    </span>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className='border-t p-3'>
        {closed ? (
          <p className='py-2 text-center text-sm text-muted-foreground'>
            Pesanan dibatalkan, diskusi ditutup.
          </p>
        ) : lockedNotice ? (
          lockedNotice
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void send()
            }}
          >
            <input
              ref={fileInput}
              type='file'
              accept={ACCEPTED_FILES}
              className='hidden'
              onChange={attach}
            />
            {/* satu kotak tulis: lampiran, teks, dan kirim */}
            <div className='rounded-sm border bg-background p-1.5 shadow-xs transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20'>
              {pendingFile && (
                <div className='mb-1.5 flex'>
                  <div className='flex max-w-full items-center gap-2 rounded-sm border bg-muted/40 py-1 ps-1 pe-1'>
                    <FileIcon name={pendingFile.name} className='size-8' />
                    <div className='min-w-0 pe-1'>
                      <p className='max-w-56 truncate text-sm font-medium sm:max-w-80'>
                        {pendingFile.name}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        {formatBytes(pendingFile.size)}
                      </p>
                    </div>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      className='size-7 shrink-0 text-muted-foreground'
                      disabled={sending}
                      onClick={() => setPendingFile(null)}
                    >
                      <HugeiconsIcon icon={Cancel01Icon} className='size-3.5' />
                      <span className='sr-only'>Batalkan lampiran</span>
                    </Button>
                  </div>
                </div>
              )}
              <div className='flex items-end gap-1'>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      className='size-8 shrink-0 bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                      disabled={sending}
                      onClick={() => fileInput.current?.click()}
                    >
                      <HugeiconsIcon
                        icon={Attachment01Icon}
                        className='size-4'
                      />
                      <span className='sr-only'>Lampirkan file</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side='top'>
                    Lampirkan file, maks. 10 MB
                  </TooltipContent>
                </Tooltip>
                <Textarea
                  rows={1}
                  value={body}
                  maxLength={5000}
                  onChange={(event) => setBody(event.target.value)}
                  onKeyDown={(event) => {
                    // Enter kirim, Shift+Enter baris baru
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      void send()
                    }
                  }}
                  placeholder={
                    pendingFile ? 'Tambahkan pesan...' : 'Tulis pesan...'
                  }
                  className='field-sizing-content max-h-40 min-h-8 resize-none border-0 bg-transparent px-1.5 py-1.5 shadow-none focus-visible:ring-0 dark:bg-transparent'
                />
                <Button
                  type='submit'
                  size='icon'
                  className={cn(
                    'size-8 shrink-0 transition-colors',
                    !canSend &&
                      'bg-muted text-muted-foreground shadow-none hover:bg-muted'
                  )}
                  disabled={!canSend}
                >
                  {sending ? (
                    <Spinner />
                  ) : (
                    <HugeiconsIcon icon={SentIcon} className='size-4' />
                  )}
                  <span className='sr-only'>Kirim</span>
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
