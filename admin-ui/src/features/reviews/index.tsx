import { useCallback } from 'react'
import { format } from 'date-fns'
import { getRouteApi, Link } from '@tanstack/react-router'
import { StarIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { PaginationBar } from '@/components/pagination-bar'
import { StarRating } from './components/star-rating'
import {
  type Review,
  type ReviewsQuery,
  useReviews,
  useReviewsSummary,
} from './data/reviews-api'

const route = getRouteApi('/_authenticated/reviews/')

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')

/** Menu Ulasan (admin): rating dan komentar dari user. */
export function Reviews() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const query: ReviewsQuery = {
    page: search.page ?? 1,
    limit: search.pageSize ?? 10,
    rating: search.rating,
  }
  const { data, isLoading, isError, refetch } = useReviews(query)
  const { data: summary } = useReviewsSummary()
  const reviews = data?.data ?? []
  const total = data?.meta.total ?? 0

  const onChange = useCallback(
    (next: Partial<typeof search>) =>
      navigate({
        search: (prev) => {
          const merged = { ...prev, ...next }
          return {
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            pageSize:
              merged.pageSize && merged.pageSize !== 10
                ? merged.pageSize
                : undefined,
            rating: merged.rating,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  const tabs: { value?: number; label: string; count?: number }[] = [
    { label: 'Semua', count: summary?.total },
    ...[5, 4, 3, 2, 1].map((star) => ({
      value: star,
      label: `${star} bintang`,
      count: summary?.byRating.find((row) => row.rating === star)?.count,
    })),
  ]

  return (
    <>
      <Header />
      <PageHeader title='Ulasan' />
      <Main className='flex flex-col gap-6'>
        <SummaryCard summary={summary} />

        <div className='overflow-hidden rounded-sm border bg-card'>
          <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3'>
            <div className='flex flex-wrap gap-1'>
              {tabs.map((tab) => {
                const active = search.rating === tab.value
                return (
                  <Button
                    key={tab.label}
                    variant='ghost'
                    size='sm'
                    aria-pressed={active}
                    onClick={() => onChange({ rating: tab.value, page: 1 })}
                    className={cn(
                      'gap-1.5 font-normal text-muted-foreground',
                      active &&
                        'bg-muted font-medium text-foreground hover:bg-muted'
                    )}
                  >
                    {tab.value ? (
                      <>
                        {tab.value}
                        <HugeiconsIcon
                          icon={StarIcon}
                          className='size-3.5 fill-amber-400 text-amber-400'
                        />
                      </>
                    ) : (
                      tab.label
                    )}
                    {tab.count !== undefined && (
                      <span
                        className={cn(
                          'ms-0.5 min-w-5 rounded-sm px-1.5 text-center text-xs tabular-nums',
                          active
                            ? 'bg-background text-foreground'
                            : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {tab.count}
                      </span>
                    )}
                  </Button>
                )
              })}
            </div>
          </div>

          {isLoading ? (
            <div className='divide-y'>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className='flex gap-4 px-4 py-4'>
                  <Skeleton className='size-10 rounded-full' />
                  <div className='flex-1 space-y-2'>
                    <Skeleton className='h-4 w-40' />
                    <Skeleton className='h-3 w-full max-w-md' />
                  </div>
                </div>
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className='flex flex-col items-center gap-2 px-4 py-16 text-center'>
              <div className='flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={StarIcon} className='size-5' />
              </div>
              <p className='font-medium'>
                {isError ? 'Gagal memuat ulasan' : 'Belum ada ulasan'}
              </p>
              <p className='max-w-sm text-sm text-muted-foreground'>
                {isError
                  ? 'Periksa koneksi ke server, lalu coba lagi.'
                  : 'User bisa memberi ulasan setelah pesanannya ditandai Selesai.'}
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
            <ul className='divide-y'>
              {reviews.map((review) => (
                <ReviewRow key={review.id} review={review} />
              ))}
            </ul>
          )}

          {total > 0 && data && (
            <PaginationBar
              page={query.page}
              pageCount={Math.max(1, data.meta.totalPages)}
              pageSize={query.limit}
              onPageChange={(page) => onChange({ page })}
              onPageSizeChange={(pageSize) => onChange({ pageSize, page: 1 })}
            />
          )}
        </div>
      </Main>
    </>
  )
}

function SummaryCard({
  summary,
}: {
  summary: ReturnType<typeof useReviewsSummary>['data']
}) {
  if (!summary) return <Skeleton className='h-40 rounded-sm' />
  return (
    <div className='grid gap-6 rounded-sm border bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center'>
      <div className='flex flex-col items-center gap-1.5 sm:border-e sm:pe-10'>
        <p className='text-4xl font-semibold tracking-tight tabular-nums'>
          {summary.average?.toLocaleString('id-ID') ?? '0'}
        </p>
        <StarRating value={Math.round(summary.average ?? 0)} />
        <p className='text-sm text-muted-foreground'>
          dari {summary.total} ulasan
        </p>
      </div>
      <ul className='grid gap-2'>
        {summary.byRating.map((row) => {
          const percent = summary.total
            ? Math.round((row.count / summary.total) * 100)
            : 0
          return (
            <li key={row.rating} className='flex items-center gap-4 text-sm'>
              <span className='flex w-10 shrink-0 items-center gap-1 text-muted-foreground tabular-nums'>
                {row.rating}
                <HugeiconsIcon
                  icon={StarIcon}
                  className='size-3.5 fill-amber-400 text-amber-400'
                />
              </span>
              <span className='h-2 flex-1 overflow-hidden rounded-full bg-muted'>
                <span
                  className='block h-full rounded-full bg-amber-400'
                  style={{ width: `${percent}%` }}
                />
              </span>
              <span className='w-24 shrink-0 text-end text-muted-foreground tabular-nums'>
                {row.count} ulasan
                <span className='ms-1.5 text-xs'>({percent}%)</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ReviewRow({ review }: { review: Review }) {
  return (
    <li className='px-5 py-4'>
      <div className='flex items-start gap-3'>
        <Avatar className='size-10'>
          <AvatarFallback className='text-sm font-medium text-muted-foreground'>
            {initials(review.customer.name)}
          </AvatarFallback>
        </Avatar>
        <div className='min-w-0 flex-1'>
          <p className='truncate font-medium'>{review.customer.name}</p>
          <div className='mt-0.5 flex items-center gap-2 text-xs text-muted-foreground'>
            <Link
              to='/orders/$orderId'
              params={{ orderId: review.order.id }}
              className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors hover:text-foreground'
            >
              {review.order.code}
            </Link>
            <span className='truncate'>{review.order.serviceName}</span>
          </div>
        </div>
        <div className='flex shrink-0 flex-col items-end gap-1'>
          <StarRating value={review.rating} />
          <span className='text-xs text-muted-foreground'>
            {format(new Date(review.createdAt), 'd MMM yyyy', {
              locale: localeId,
            })}
          </span>
        </div>
      </div>

      <div className='mt-3 sm:ps-13'>
        <p
          className={cn(
            'text-sm leading-relaxed whitespace-pre-wrap',
            !review.comment && 'text-muted-foreground italic'
          )}
        >
          {review.comment ?? 'Tanpa komentar'}
        </p>
      </div>
    </li>
  )
}
