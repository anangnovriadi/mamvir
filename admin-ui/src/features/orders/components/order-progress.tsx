import { format } from 'date-fns'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { type Order, useOrderProgress } from '../data/orders-api'

type StepState = 'done' | 'current' | 'todo'

const date = (value: string) =>
  format(new Date(value), 'd MMM yyyy, HH:mm', { locale: localeId })

/**
 * Timeline pesanan dua tahap: dari pemesanan, Pembayaran Awal, pengerjaan (langkah dari
 * menu Tugas), hasil dikirim, Pembayaran Akhir, sampai selesai.
 */
export function OrderProgress({ order }: { order: Order }) {
  const invoice = order.invoice
  const started = !!invoice?.payment.initialPaidAt
  const { data: tasks, isLoading } = useOrderProgress(order.id, started)
  if (!invoice) return null

  const delivered = !!order.deliveredAt
  const paid = invoice.status === 'paid'
  const completed = order.status === 'completed'
  const state = (done: boolean, current: boolean): StepState =>
    done ? 'done' : current ? 'current' : 'todo'

  const steps: {
    label: string
    at?: string | null
    state: StepState
    children?: React.ReactNode
  }[] = [
    { label: 'Pesanan dibuat', at: order.createdAt, state: 'done' },
    {
      label: 'Pembayaran Awal diterima',
      at: invoice.payment.initialPaidAt,
      state: state(started, !started),
    },
    {
      label: 'Dikerjakan',
      state: state(delivered, started && !delivered),
      children: started ? (
        isLoading ? (
          <Skeleton className='h-10 w-full' />
        ) : tasks?.length ? (
          <ul className='grid gap-1.5'>
            {tasks.map((task) => (
              <li key={task.id} className='flex items-start gap-2 text-xs'>
                <span
                  className={cn(
                    'mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-sm border',
                    task.status === 'done'
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : task.status === 'in_progress'
                        ? 'border-sky-400 bg-sky-50 dark:bg-sky-950'
                        : 'bg-background'
                  )}
                >
                  {task.status === 'done' && (
                    <HugeiconsIcon icon={Tick02Icon} className='size-2.5' />
                  )}
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1',
                    task.status === 'done' &&
                      'text-muted-foreground line-through'
                  )}
                >
                  {task.title}
                </span>
                {task.dueDate && task.status !== 'done' && (
                  <span className='shrink-0 text-muted-foreground'>
                    {format(new Date(task.dueDate), 'd MMM', {
                      locale: localeId,
                    })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : undefined
      ) : undefined,
    },
    {
      label: 'Hasil dikirim',
      at: order.deliveredAt,
      state: state(delivered, false),
    },
    {
      label: 'Pembayaran Akhir diterima',
      at: paid ? invoice.paidAt : null,
      state: state(paid, delivered && !paid),
    },
    { label: 'Selesai', state: state(completed, paid && !completed) },
  ]

  return (
    <ol className='grid'>
      {steps.map((step, index) => (
        <li key={step.label} className='relative flex gap-3 pb-4 last:pb-0'>
          {/* garis dari tengah lingkaran ini ke tengah lingkaran berikutnya, tertutup lingkaran */}
          {index < steps.length - 1 && (
            <span
              className={cn(
                'absolute top-3 -bottom-3 left-[9px] w-px',
                step.state === 'done' ? 'bg-emerald-300' : 'bg-border'
              )}
            />
          )}
          <span
            className={cn(
              'relative z-10 mt-0.5 flex size-[19px] shrink-0 items-center justify-center rounded-full border-2',
              step.state === 'done' &&
                'border-emerald-500 bg-emerald-500 text-white',
              step.state === 'current' &&
                'border-sky-500 bg-background ring-4 ring-sky-100 dark:ring-sky-950',
              step.state === 'todo' && 'border-border bg-background'
            )}
          >
            {step.state === 'done' && (
              <HugeiconsIcon icon={Tick02Icon} className='size-3' />
            )}
            {step.state === 'current' && (
              <span className='size-1.5 rounded-full bg-sky-500' />
            )}
          </span>
          <div className='grid min-w-0 flex-1 gap-1.5'>
            <div>
              <p
                className={cn(
                  'text-sm font-medium',
                  step.state === 'todo' && 'text-muted-foreground'
                )}
              >
                {step.label}
              </p>
              {step.at && (
                <p className='text-xs text-muted-foreground'>{date(step.at)}</p>
              )}
            </div>
            {step.children}
          </div>
        </li>
      ))}
    </ol>
  )
}
