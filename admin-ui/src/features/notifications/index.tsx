import { useState } from 'react'
import {
  format,
  formatDistanceToNowStrict,
  isToday,
  isYesterday,
} from 'date-fns'
import { Notification01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { PaginationBar } from '@/components/pagination-bar'
import { OrderCodeChip } from './components/order-code-chip'
import {
  type AppNotification,
  NOTIFICATION_ICONS,
  useMarkAllNotificationsRead,
  useNotificationCounts,
  useNotifications,
} from './data/notifications-api'
import { useOpenNotification } from './data/use-open-notification'

type Filter = 'all' | 'unread'

function groupLabel(date: Date) {
  if (isToday(date)) return 'Hari ini'
  if (isYesterday(date)) return 'Kemarin'
  return 'Sebelumnya'
}

/** Kelompokkan per hari, urutan tetap terbaru dulu. */
function groupByDay(items: AppNotification[]) {
  const groups: { label: string; items: AppNotification[] }[] = []
  for (const item of items) {
    const label = groupLabel(new Date(item.createdAt))
    const last = groups[groups.length - 1]
    if (last?.label === label) last.items.push(item)
    else groups.push({ label, items: [item] })
  }
  return groups
}

export function Notifications() {
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const { data: counts } = useNotificationCounts()
  const { data, isLoading, isError, isFetching, refetch } = useNotifications({
    page,
    limit: pageSize,
    unread: filter === 'unread',
  })
  const markAllRead = useMarkAllNotificationsRead()
  const openNotification = useOpenNotification()

  const unreadCount = counts?.unread ?? 0
  const items = data?.data ?? []
  const total = data?.meta.total ?? 0
  const pageCount = Math.max(1, data?.meta.totalPages ?? 1)
  // halaman tetap valid saat jumlah berkurang (mis. setelah ditandai dibaca)
  if (data && page > pageCount) setPage(pageCount)

  const tabs: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'Semua', count: counts?.total ?? 0 },
    { value: 'unread', label: 'Belum dibaca', count: unreadCount },
  ]

  return (
    <>
      <Header />
      <PageHeader
        title='Notifikasi'
        actions={
          <Button
            variant='outline'
            size='sm'
            disabled={unreadCount === 0}
            loading={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            Tandai semua sudah dibaca
          </Button>
        }
      />

      <Main>
        <div className='overflow-hidden rounded-sm border bg-card'>
          {/* filter */}
          <div className='flex gap-1 border-b px-4 py-3'>
            {tabs.map((tab) => (
              <Button
                key={tab.value}
                variant='ghost'
                size='sm'
                aria-pressed={filter === tab.value}
                onClick={() => {
                  setFilter(tab.value)
                  setPage(1)
                }}
                className={cn(
                  'gap-2 font-normal text-muted-foreground',
                  filter === tab.value &&
                    'bg-muted font-medium text-foreground hover:bg-muted'
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-medium tabular-nums',
                    filter === tab.value
                      ? 'bg-background text-foreground shadow-xs'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  {tab.count}
                </span>
              </Button>
            ))}
          </div>

          {isLoading ? (
            <div className='divide-y'>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className='flex gap-4 px-4 py-4'>
                  <Skeleton className='size-9 rounded-sm' />
                  <div className='flex-1 space-y-2'>
                    <Skeleton className='h-4 w-56' />
                    <Skeleton className='h-3.5 w-80 max-w-full' />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
              <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={Notification01Icon} className='size-5' />
              </div>
              <p className='font-medium'>
                {isError
                  ? 'Gagal memuat notifikasi'
                  : filter === 'unread'
                    ? 'Semua notifikasi sudah dibaca'
                    : 'Belum ada notifikasi'}
              </p>
              <p className='text-sm text-muted-foreground'>
                {isError
                  ? 'Periksa koneksi ke server, lalu coba lagi.'
                  : 'Kabar pesanan, pesan, dan jadwal akan muncul di sini.'}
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
              {groupByDay(items).map((group) => (
                <section key={group.label}>
                  <h2 className='border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground'>
                    {group.label}
                  </h2>
                  <ul className='divide-y border-b last:border-b-0'>
                    {group.items.map((n) => (
                      <li key={n.id}>
                        <button
                          type='button'
                          onClick={() => openNotification(n)}
                          className={cn(
                            'flex w-full items-start gap-4 px-4 py-4 text-start transition-colors hover:bg-muted/50',
                            !n.read && 'bg-muted/20'
                          )}
                        >
                          <span className='flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                            <HugeiconsIcon
                              icon={NOTIFICATION_ICONS[n.type]}
                              className='size-4'
                            />
                          </span>
                          <span className='grid min-w-0 flex-1 gap-0.5'>
                            <span className='flex flex-wrap items-center gap-2'>
                              <span
                                className={cn(
                                  'text-sm',
                                  n.read ? 'font-normal' : 'font-medium'
                                )}
                              >
                                {n.title}
                              </span>
                              {n.orderCode && (
                                <OrderCodeChip code={n.orderCode} />
                              )}
                            </span>
                            <span className='text-sm text-muted-foreground'>
                              {n.body}
                            </span>
                          </span>
                          <span className='flex shrink-0 items-center gap-3'>
                            <span
                              className='text-xs whitespace-nowrap text-muted-foreground'
                              title={format(
                                new Date(n.createdAt),
                                'd MMM yyyy, HH:mm',
                                {
                                  locale: localeId,
                                }
                              )}
                            >
                              {formatDistanceToNowStrict(
                                new Date(n.createdAt),
                                {
                                  addSuffix: true,
                                  locale: localeId,
                                }
                              )}
                            </span>
                            <span
                              className={cn(
                                'size-2 rounded-full',
                                n.read ? 'bg-transparent' : 'bg-primary'
                              )}
                            />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {/* pagination selalu tampil selama ada data */}
          {total > 0 && (
            <PaginationBar
              page={page}
              pageCount={pageCount}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
            />
          )}
        </div>
      </Main>
    </>
  )
}
