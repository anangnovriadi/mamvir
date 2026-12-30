import { useState } from 'react'
import { format } from 'date-fns'
import { Link } from '@tanstack/react-router'
import { Calendar03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { FileChip } from '@/features/documents/components/file-chip'
import { useOrderDocuments } from '@/features/documents/data/documents-api'
import { InvoiceStatusBadge } from '@/features/invoices/components/invoice-status-badge'
import { BookSessionDialog } from '@/features/my-schedules/book-session-dialog'
import { ChatLockNotice } from '@/features/payments/components/chat-lock-notice'
import { PaymentAction } from '@/features/payments/components/payment-action'
import { usePaymentWatcher } from '@/features/payments/data/payments-api'
import { OrderReview } from '@/features/reviews/components/order-review'
import { GoogleMeetLogo } from '@/features/schedules/components/google-meet'
import {
  STATUS_LABELS as SCHEDULE_STATUS_LABELS,
  isUrl,
  timeRange,
} from '@/features/schedules/data/format'
import {
  type Schedule,
  useOrderSchedules,
} from '@/features/schedules/data/schedules-api'
import {
  CATEGORY_LABELS,
  ORDER_STATUSES,
  STATUS_LABELS,
  formatRupiah,
} from '../data/labels'
import {
  type Order,
  type OrderStatus,
  useOrder,
  useUpdateOrderStatus,
} from '../data/orders-api'
import { CancelOrder } from './cancel-order'
import { OrderChat } from './order-chat'
import { OrderDeliverables } from './order-deliverables'
import { OrderProgress } from './order-progress'
import { StatusBadge } from './status-badge'

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

/** Nilai kosong untuk baris info. */
function EmptyValue({ children }: { children: React.ReactNode }) {
  return <span className='text-muted-foreground'>{children}</span>
}

function InfoRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className='grid gap-1 px-5 py-3'>
      <dt className='text-xs text-muted-foreground'>{label}</dt>
      <dd className='text-sm'>{children}</dd>
    </div>
  )
}

/** Sesi terjadwal pesanan ini, terlihat oleh user dan admin. */
function OrderSchedules({
  order,
  bookable,
}: {
  order: Order
  /** User boleh memilih jadwal sendiri: pesanan lunas dan masih berjalan. */
  bookable: boolean
}) {
  const { data: schedules, isLoading } = useOrderSchedules(order.id)
  const [booking, setBooking] = useState(false)
  if (isLoading) return <Skeleton className='h-12 w-full' />
  // sama dengan Jadwal Saya: tombol muncul selama belum ada sesi yang terjadwal
  const canBook =
    bookable && !schedules?.some((schedule) => schedule.status === 'scheduled')
  return (
    <div className='grid gap-2'>
      {schedules?.length ? (
        <ScheduleList schedules={schedules} />
      ) : (
        <EmptyValue>Belum ada jadwal</EmptyValue>
      )}
      {canBook && (
        <Button size='sm' className='w-full' onClick={() => setBooking(true)}>
          <HugeiconsIcon icon={Calendar03Icon} className='size-4' />
          Pilih Jadwal
        </Button>
      )}
      {booking && (
        <BookSessionDialog
          order={{
            orderId: order.id,
            code: order.code,
            serviceName: order.service.name,
          }}
          onClose={() => setBooking(false)}
        />
      )}
    </div>
  )
}

function ScheduleList({ schedules }: { schedules: Schedule[] }) {
  return (
    <ul className='grid gap-2'>
      {schedules.map((schedule) => {
        const closed = schedule.status !== 'scheduled'
        return (
          <li
            key={schedule.id}
            className={cn(
              'rounded-sm border px-3 py-2',
              closed && 'bg-muted/40 text-muted-foreground'
            )}
          >
            <div className='flex items-start justify-between gap-2'>
              <p className={cn('font-medium', closed && 'line-through')}>
                {schedule.title}
              </p>
              {closed && (
                <span className='shrink-0 text-xs'>
                  {SCHEDULE_STATUS_LABELS[schedule.status]}
                </span>
              )}
            </div>
            <p className='text-xs text-muted-foreground'>
              {format(new Date(schedule.startsAt), 'EEE, d MMM yyyy', {
                locale: localeId,
              })}{' '}
              · {timeRange(schedule)}
            </p>
            {!closed && (
              <div className='mt-2 flex items-center gap-2'>
                <GoogleMeetLogo />
                {isUrl(schedule.location) ? (
                  <a
                    href={schedule.location!}
                    target='_blank'
                    rel='noreferrer'
                    className='text-xs font-medium underline-offset-4 hover:underline'
                  >
                    Gabung Google Meet
                  </a>
                ) : (
                  <span className='text-xs text-muted-foreground'>
                    Link Google Meet menyusul
                  </span>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** File pesanan ini (lampiran saat memesan dan file di diskusi); file hasil punya bagian sendiri. */
function OrderFiles({ orderId }: { orderId: string }) {
  const { data, isLoading } = useOrderDocuments(orderId)
  const files = data?.filter((file) => file.source !== 'deliverable')
  if (isLoading) return <Skeleton className='h-12 w-full' />
  if (!files?.length) {
    return <EmptyValue>Belum ada file</EmptyValue>
  }
  return (
    <div className='grid gap-2'>
      {files.map((file) => (
        <FileChip key={file.id} file={file} className='max-w-none' />
      ))}
    </div>
  )
}

/** Rincian tagihan dua tahap: total, Pembayaran Awal, dan Pembayaran Akhir. */
function InstallmentBreakdown({
  invoice,
}: {
  invoice: NonNullable<Order['invoice']>
}) {
  const { initialAmount, finalAmount, initialPaidAt } = invoice.payment
  const rows = [
    {
      label: 'Pembayaran Awal (50%)',
      amount: initialAmount,
      paid: !!initialPaidAt,
    },
    {
      label: 'Pembayaran Akhir',
      amount: finalAmount,
      paid: invoice.status === 'paid',
    },
  ]
  return (
    <div className='grid gap-2'>
      <div className='flex items-center justify-between gap-2'>
        <div>
          <p className='font-medium tabular-nums'>
            {formatRupiah(invoice.amount)}
          </p>
          <p className='text-xs text-muted-foreground'>{invoice.code}</p>
        </div>
        <InvoiceStatusBadge status={invoice.status} />
      </div>
      <ul className='divide-y rounded-sm border text-xs'>
        {rows.map((row) => (
          <li
            key={row.label}
            className='flex items-center justify-between gap-2 px-3 py-2'
          >
            <span className='text-muted-foreground'>{row.label}</span>
            <span className='flex items-center gap-2'>
              <span className='font-medium tabular-nums'>
                {formatRupiah(row.amount)}
              </span>
              <span
                className={cn(
                  'rounded-sm px-1.5 py-0.5 text-[11px] font-medium',
                  row.paid
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {row.paid ? 'Lunas' : 'Belum'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

type Props = { orderId: string; mode: 'user' | 'admin' }

export function OrderDetail({ orderId, mode }: Props) {
  const { data: order, isLoading, isError } = useOrder(orderId)
  const updateStatus = useUpdateOrderStatus(orderId)
  const backTo = mode === 'admin' ? '/orders' : '/my-services'
  // user: cek pembayaran ke Midtrans berkala selama tagihan masih bisa dibayar
  usePaymentWatcher(
    order?.invoice?.id,
    order?.invoice?.status,
    mode === 'user' &&
      !!order?.invoice?.payment.nextStage &&
      order.status !== 'cancelled'
  )

  async function changeStatus(status: OrderStatus) {
    try {
      await updateStatus.mutateAsync(status)
      toast.success(`Status diubah menjadi ${STATUS_LABELS[status]}.`)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengubah status.'))
    }
  }

  if (isLoading) {
    return (
      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]'>
        <Skeleton className='h-[28rem]' />
        <Skeleton className='h-80' />
      </div>
    )
  }

  if (isError || !order) {
    return (
      <div className='flex flex-col items-center gap-2 rounded-sm border bg-card px-4 py-16 text-center'>
        <p className='font-medium'>Pesanan tidak ditemukan</p>
        <p className='text-sm text-muted-foreground'>
          Pesanan ini tidak ada atau bukan milik akun Anda.
        </p>
        <Button size='sm' className='mt-1' asChild>
          <Link to={backTo}>Ke Daftar Pesanan</Link>
        </Button>
      </div>
    )
  }

  const date = (value: string) =>
    format(new Date(value), 'd MMM yyyy, HH:mm', { locale: localeId })

  return (
    <div className='grid min-h-0 flex-1 gap-6 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_340px] lg:overflow-hidden'>
      <OrderChat
        orderId={order.id}
        closed={order.status === 'cancelled'}
        lockedNotice={
          // diskusi terbuka sejak dibayar (penuh atau Pembayaran Awal)
          order.invoice && order.invoice.status === 'unpaid' ? (
            <ChatLockNotice
              mode={mode}
              invoice={{ id: order.invoice.id, code: order.invoice.code }}
            />
          ) : undefined
        }
        contact={
          mode === 'admin'
            ? {
                name: order.customer.name,
                subtitle: order.customer.email,
                code: order.code,
                initials: initials(order.customer.name),
              }
            : {
                name: 'Admin Mamvir',
                subtitle: order.service.name,
                code: order.code,
                initials: 'AM',
              }
        }
      />

      {/* kepala panel tetap di tempat; hanya isi di bawahnya yang digulir.
          Batang gulir bawaan sistem (di Mac muncul saat digulir) agar garis tetap penuh */}
      <aside className='flex flex-col rounded-sm border bg-card lg:min-h-0 lg:overflow-hidden'>
        {/* gaya sama dengan kepala diskusi di sebelahnya */}
        <div className='flex shrink-0 items-center justify-between gap-3 rounded-t-sm border-b bg-muted/50 px-4 py-3'>
          <div className='min-w-0'>
            <h2 className='truncate text-sm font-semibold'>
              {order.service.name}
            </h2>
            <div className='mt-0.5 flex min-w-0 items-center gap-2'>
              <span className='truncate text-xs text-muted-foreground'>
                {CATEGORY_LABELS[order.service.category]}
              </span>
              <span className='shrink-0 rounded-sm border bg-background px-1.5 py-px text-[11px] font-medium tracking-wide whitespace-nowrap text-muted-foreground'>
                {order.code}
              </span>
            </div>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <dl className='relative divide-y lg:min-h-0 lg:flex-1 lg:[scrollbar-width:auto] lg:[scrollbar-color:auto] lg:overflow-y-auto'>
          {mode === 'admin' && (
            <InfoRow label='Status'>
              <Select
                value={order.status}
                onValueChange={(value) => changeStatus(value as OrderStatus)}
                disabled={updateStatus.isPending}
              >
                <SelectTrigger className='h-9 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ORDER_STATUSES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {STATUS_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </InfoRow>
          )}
          {mode === 'admin' && (
            <InfoRow label='User'>
              <p className='font-medium'>{order.customer.name}</p>
              <p className='text-muted-foreground'>{order.customer.email}</p>
              {order.customer.phone && (
                <a
                  href={`https://wa.me/${order.customer.phone}`}
                  target='_blank'
                  rel='noreferrer'
                  className='text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
                >
                  WhatsApp 0{order.customer.phone.replace(/^62/, '')}
                </a>
              )}
            </InfoRow>
          )}
          <InfoRow label='Pembayaran'>
            {order.invoice?.payment.installment ? (
              <InstallmentBreakdown invoice={order.invoice} />
            ) : order.invoice ? (
              <div className='flex items-center justify-between gap-2'>
                <div>
                  <p className='font-medium tabular-nums'>
                    {formatRupiah(order.invoice.amount)}
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    {order.invoice.code}
                    {order.invoice.paidAt &&
                      ` · Lunas ${date(order.invoice.paidAt)}`}
                  </p>
                </div>
                <InvoiceStatusBadge status={order.invoice.status} />
              </div>
            ) : (
              <EmptyValue>Belum ada tagihan</EmptyValue>
            )}
            {mode === 'user' &&
              order.invoice &&
              order.status !== 'cancelled' && (
                <PaymentAction
                  invoice={order.invoice}
                  deliveredAt={order.deliveredAt}
                />
              )}
            {/* user bisa membatalkan sendiri selama belum dikonfirmasi dan belum dibayar */}
            {mode === 'user' &&
              order.status === 'pending' &&
              order.invoice?.status === 'unpaid' && (
                <CancelOrder
                  order={{
                    id: order.id,
                    code: order.code,
                    serviceName: order.service.name,
                  }}
                />
              )}
            {mode === 'admin' && order.invoice && (
              <Link
                to='/invoices'
                search={{ search: order.invoice.code }}
                className='mt-1 inline-block text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
              >
                Kelola di Tagihan
              </Link>
            )}
          </InfoRow>
          {order.status === 'completed' && (
            <InfoRow label='Ulasan'>
              <OrderReview
                mode={mode}
                order={{
                  id: order.id,
                  code: order.code,
                  serviceName: order.service.name,
                }}
              />
            </InfoRow>
          )}
          {/* layanan dua tahap: progres pengerjaan dan file hasil */}
          {order.invoice?.payment.installment &&
            order.status !== 'cancelled' && (
              <>
                <InfoRow label='Progres Pengerjaan'>
                  <OrderProgress order={order} />
                </InfoRow>
                <InfoRow label='Hasil Pengerjaan'>
                  <OrderDeliverables order={order} mode={mode} />
                </InfoRow>
              </>
            )}
          <InfoRow label='Harga mulai'>
            {formatRupiah(order.service.price)}{' '}
            <span className='text-muted-foreground'>
              per {order.service.unit}
            </span>
          </InfoRow>
          <InfoRow label='Dipesan'>{date(order.createdAt)}</InfoRow>
          <InfoRow label='Terakhir diperbarui'>{date(order.updatedAt)}</InfoRow>
          {/* hanya Tutoring & Asistensi yang punya sesi dengan mentor */}
          {order.service.category === 'tutoring' && (
            <InfoRow label='Jadwal'>
              <OrderSchedules
                order={order}
                bookable={
                  mode === 'user' &&
                  order.invoice?.status === 'paid' &&
                  order.status !== 'completed' &&
                  order.status !== 'cancelled'
                }
              />
            </InfoRow>
          )}
          <InfoRow label='Lampiran'>
            <OrderFiles orderId={order.id} />
          </InfoRow>
          <InfoRow label='Masa Simpan File'>
            {order.fileKeepDays} hari sejak diunggah
            <p className='mt-0.5 text-xs text-muted-foreground'>
              Setelah itu file dihapus otomatis. Riwayat pesanan tetap
              tersimpan.
            </p>
          </InfoRow>
          <InfoRow label='Catatan'>
            {order.notes ? (
              <p className='whitespace-pre-wrap'>{order.notes}</p>
            ) : (
              <EmptyValue>Tidak ada catatan</EmptyValue>
            )}
          </InfoRow>
        </dl>
      </aside>
    </div>
  )
}
