import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SERVICE_CATEGORIES } from '@/features/orders/data/categories'
import { CATEGORY_LABELS, formatRupiah } from '@/features/orders/data/labels'
import {
  type ServiceCategory,
  type ServiceItem,
  useServices,
  useUnpaidServices,
} from '@/features/orders/data/orders-api'

const CATEGORIES = SERVICE_CATEGORIES

type Props = { onOrder: (service: ServiceItem) => void }

/** Katalog layanan di dashboard user: pilih kategori, lalu pesan langsung. */
export function ServiceCatalog({ onOrder }: Props) {
  const { data: services = [], isLoading } = useServices()
  const { data: unpaid = [] } = useUnpaidServices()
  const unpaidByService = new Map(unpaid.map((item) => [item.serviceId, item]))
  const [category, setCategory] = useState<ServiceCategory>('tutoring')
  const active = CATEGORIES.find((item) => item.value === category)!
  const items = services.filter((service) => service.category === category)

  return (
    <Card className='gap-0 p-0'>
      <CardHeader className='flex flex-wrap items-start justify-between gap-3 border-b px-6 py-5'>
        <div>
          <CardTitle>Pesan Layanan</CardTitle>
          <CardDescription className='mt-1'>
            Pilih layanan sesuai kebutuhan skripsi psikologi Anda.
          </CardDescription>
        </div>
        {/* di HP tiga kolom sama lebar, ikon di atas label */}
        <div className='grid w-full grid-cols-3 gap-1 rounded-sm bg-muted p-1 sm:flex sm:w-auto sm:flex-wrap'>
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              type='button'
              aria-pressed={category === item.value}
              onClick={() => setCategory(item.value)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 rounded-[6px] px-1.5 py-2 text-center text-xs leading-tight text-muted-foreground transition-colors hover:text-foreground sm:h-8 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-0 sm:text-sm',
                category === item.value &&
                  'bg-background font-medium text-foreground shadow-xs'
              )}
            >
              <HugeiconsIcon icon={item.icon} className='size-4 shrink-0' />
              {CATEGORY_LABELS[item.value]}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className='p-6'>
        <p className='mb-4 text-sm text-muted-foreground'>{active.desc}</p>
        {isLoading ? (
          <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className='h-32 rounded-sm' />
            ))}
          </div>
        ) : (
          <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {items.map((service) => (
              <div
                key={service.id}
                className='group flex flex-col rounded-sm border bg-card transition-colors hover:border-foreground/20'
              >
                <div className='flex flex-1 gap-3 p-4'>
                  <span className='flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground transition-colors group-hover:bg-sky-50 group-hover:text-sky-700 dark:group-hover:bg-sky-950 dark:group-hover:text-sky-300'>
                    <HugeiconsIcon icon={active.icon} className='size-4' />
                  </span>
                  <div className='min-w-0'>
                    <p className='font-medium'>{service.name}</p>
                    <p className='mt-0.5 line-clamp-2 text-sm text-muted-foreground'>
                      {service.description}
                    </p>
                  </div>
                </div>
                <div className='flex items-end justify-between gap-3 rounded-b-sm border-t bg-muted/50 px-4 py-3'>
                  <div className='leading-tight'>
                    <p className='text-xs text-muted-foreground'>
                      {unpaidByService.get(service.id)
                        ? `Belum dibayar (${unpaidByService.get(service.id)!.code})`
                        : 'Mulai'}
                    </p>
                    <p className='mt-0.5 font-semibold tabular-nums'>
                      {formatRupiah(service.price)}
                      <span className='text-xs font-normal text-muted-foreground'>
                        {' '}
                        per {service.unit}
                      </span>
                    </p>
                  </div>
                  {unpaidByService.get(service.id) ? (
                    <Button
                      size='sm'
                      variant='outline'
                      className='bg-background'
                      asChild
                    >
                      <Link
                        to='/my-services/$orderId'
                        params={{
                          orderId: unpaidByService.get(service.id)!.orderId,
                        }}
                      >
                        Bayar Dulu
                      </Link>
                    </Button>
                  ) : (
                    <Button size='sm' onClick={() => onOrder(service)}>
                      Pesan
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        className='size-4'
                      />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
