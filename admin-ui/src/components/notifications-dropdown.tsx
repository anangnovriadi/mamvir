import { useCallback, useRef, useState } from 'react'
import { formatDistanceToNowStrict } from 'date-fns'
import { Link } from '@tanstack/react-router'
import { Notification01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { OrderCodeChip } from '@/features/notifications/components/order-code-chip'
import {
  NOTIFICATION_ICONS,
  useMarkAllNotificationsRead,
  useNotificationCounts,
  useNotifications,
} from '@/features/notifications/data/notifications-api'
import { useOpenNotification } from '@/features/notifications/data/use-open-notification'

export function NotificationsDropdown() {
  const [open, setOpen] = useState(false)
  // HP: panel selebar layar (16px kiri dan kanan), bukan rata kanan dengan tombol lonceng
  // yang masih diikuti ikon lain di sebelahnya
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [alignOffset, setAlignOffset] = useState(0)
  function changeOpen(next: boolean) {
    const trigger = triggerRef.current
    if (next && trigger && window.innerWidth < 640) {
      const gap = window.innerWidth - trigger.getBoundingClientRect().right
      setAlignOffset(-(gap - 16))
    } else if (next) {
      setAlignOffset(0)
    }
    setOpen(next)
  }
  const { data: counts } = useNotificationCounts()
  // lima terbaru di dropdown; lengkapnya di halaman Notifikasi
  const { data, isLoading } = useNotifications(
    { page: 1, limit: 5 },
    { enabled: open }
  )
  const markAllRead = useMarkAllNotificationsRead()
  const openNotification = useOpenNotification()
  const unreadCount = counts?.unread ?? 0
  const latest = data?.data ?? []
  // lima notifikasi: tinggi dipotong tepat sesudah yang keempat sehingga yang kelima digulir;
  // empat atau kurang tampil utuh tanpa gulir. Diukur setiap kali daftar dipasang
  // (dropdown dibuka) atau isinya berubah, juga bila data sudah ada di cache.
  const [maxHeight, setMaxHeight] = useState<number>()
  const listRef = useCallback(
    (list: HTMLUListElement | null) => {
      if (!list) return
      const fifth = list.children[4] as HTMLElement | undefined
      // dikurangi 1px agar garis atas notifikasi kelima tidak menumpuk dengan garis tombol di bawah
      setMaxHeight(fifth ? fifth.offsetTop - 1 : undefined)
    },
    // daftar berubah: ukur ulang
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  )

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          variant='ghost'
          size='icon'
          className='relative size-9'
        >
          <HugeiconsIcon icon={Notification01Icon} className='size-5' />
          {unreadCount > 0 && (
            <span className='absolute top-2 right-2 size-2 rounded-full bg-destructive ring-2 ring-background' />
          )}
          <span className='sr-only'>
            Notifikasi
            {unreadCount > 0 ? ` (${unreadCount} belum dibaca)` : ''}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='end'
        alignOffset={alignOffset}
        sideOffset={8}
        // di HP tidak menempel ke tepi layar
        collisionPadding={16}
        className='w-[min(24rem,calc(100vw-2rem))] p-0'
      >
        <div className='flex items-center justify-between border-b px-4 py-3'>
          <p className='text-sm font-medium'>Notifikasi</p>
          {unreadCount > 0 && (
            <button
              type='button'
              disabled={markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
              className='inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground disabled:pointer-events-none'
            >
              {markAllRead.isPending && <Spinner className='size-3' />}
              Tandai semua sudah dibaca
            </button>
          )}
        </div>
        {isLoading ? (
          <div className='divide-y'>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className='flex gap-3 px-4 py-3'>
                <Skeleton className='size-8 rounded-sm' />
                <div className='flex-1 space-y-2'>
                  <Skeleton className='h-3.5 w-40' />
                  <Skeleton className='h-3 w-24' />
                </div>
              </div>
            ))}
          </div>
        ) : latest.length === 0 ? (
          <p className='px-4 py-8 text-center text-sm text-muted-foreground'>
            Belum ada notifikasi
          </p>
        ) : (
          <ul
            ref={listRef}
            style={{ maxHeight }}
            className='relative divide-y overflow-y-auto'
          >
            {latest.map((n) => (
              <li key={n.id}>
                <button
                  type='button'
                  onClick={() => {
                    openNotification(n)
                    if (n.orderId) setOpen(false)
                  }}
                  className='group flex w-full gap-3 px-4 py-3 text-start hover:bg-accent'
                >
                  <span className='flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted group-hover:bg-background'>
                    <HugeiconsIcon
                      icon={NOTIFICATION_ICONS[n.type]}
                      className='size-4'
                    />
                  </span>
                  <span className='grid flex-1 gap-0.5'>
                    <span
                      className={cn(
                        'text-sm leading-tight',
                        n.read ? 'font-normal' : 'font-medium'
                      )}
                    >
                      {n.title}
                    </span>
                    <span className='line-clamp-2 text-xs text-muted-foreground'>
                      {n.body}
                    </span>
                    <span className='mt-1 flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground'>
                      {n.orderCode && <OrderCodeChip code={n.orderCode} />}
                      {formatDistanceToNowStrict(new Date(n.createdAt), {
                        addSuffix: true,
                        locale: localeId,
                      })}
                    </span>
                  </span>
                  {!n.read && (
                    <span className='mt-1.5 size-2 shrink-0 rounded-full bg-primary' />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className='border-t p-1'>
          <Button variant='ghost' size='sm' className='w-full' asChild>
            <Link to='/notifications' onClick={() => setOpen(false)}>
              Lihat semua notifikasi
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
