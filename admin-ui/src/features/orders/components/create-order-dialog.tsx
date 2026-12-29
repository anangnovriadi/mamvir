import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { CloudUploadIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { ACCEPTED_FILES, MAX_FILE_SIZE, formatBytes } from '@/lib/files'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { FileIcon } from '@/features/documents/components/file-icon'
import { uploadDocument } from '@/features/documents/data/documents-api'
import { SERVICE_CATEGORIES } from '../data/categories'
import { CATEGORY_LABELS, formatRupiah } from '../data/labels'
import {
  type ServiceCategory,
  useCreateOrder,
  useServices,
  useUnpaidServices,
} from '../data/orders-api'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Layanan yang langsung terpilih, mis. dari katalog di dashboard. */
  defaultServiceId?: number
  /** Kategori yang dibuka lebih dulu, mis. dari landing page. */
  defaultCategory?: ServiceCategory
  /** Hanya kategori ini yang bisa dipilih, mis. Tutoring dari Jadwal Saya. */
  lockCategory?: boolean
}

/** Form pemesanan layanan untuk mahasiswa. */
export function CreateOrderDialog({
  open,
  onOpenChange,
  defaultServiceId,
  defaultCategory = 'tutoring',
  lockCategory = false,
}: Props) {
  const navigate = useNavigate()
  const { data: services = [], isLoading } = useServices()
  const createOrder = useCreateOrder()
  const [serviceId, setServiceId] = useState(
    defaultServiceId ? String(defaultServiceId) : ''
  )
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [step, setStep] = useState<'service' | 'details'>(
    defaultServiceId ? 'details' : 'service'
  )
  const [category, setCategory] = useState<ServiceCategory>(defaultCategory)
  const [dragging, setDragging] = useState(false)

  const { data: unpaid = [] } = useUnpaidServices(open)
  const unpaidByService = new Map(unpaid.map((item) => [item.serviceId, item]))
  const selected = services.find((s) => String(s.id) === serviceId)

  function close(next: boolean) {
    if (!next) {
      setServiceId('')
      setNotes('')
      setFile(null)
      setStep('service')
    }
    onOpenChange(next)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!serviceId || step !== 'details') return
    try {
      const order = await createOrder.mutateAsync({
        serviceId: Number(serviceId),
        notes: notes.trim() || undefined,
      })
      if (file) {
        // lampiran diunggah setelah pesanan dibuat; gagal unggah tidak membatalkan pesanan
        setUploading(true)
        try {
          await uploadDocument(order.id, file, 'order_attachment')
        } catch (error) {
          toast.error(
            getApiErrorMessage(error, 'Lampiran gagal diunggah.') +
              ' Anda bisa mengirimnya lewat diskusi setelah tagihan lunas.'
          )
        } finally {
          setUploading(false)
        }
      }
      toast.success(`Pesanan ${order.code} berhasil dibuat.`)
      close(false)
      navigate({ to: '/my-services/$orderId', params: { orderId: order.id } })
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal membuat pesanan.'))
    }
  }

  const activeCategory = selected?.category ?? category
  const categoryMeta = SERVICE_CATEGORIES.find(
    (item) => item.value === activeCategory
  )!
  const pending = createOrder.isPending || uploading

  function pickFile(picked: File | null | undefined) {
    if (!picked) return
    if (picked.size > MAX_FILE_SIZE) {
      toast.error('Ukuran file maksimal 10 MB.')
      return
    }
    setFile(picked)
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className='flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <form onSubmit={submit} className='flex min-h-0 flex-col'>
          <DialogHeader className='border-b px-6 pt-6 pb-4 text-start'>
            <DialogTitle>
              {lockCategory
                ? `Pesan ${CATEGORY_LABELS[defaultCategory]}`
                : 'Pesan Layanan'}
            </DialogTitle>
            <DialogDescription>
              Pilih layanan dan ceritakan kebutuhan Anda. Setelah tagihan
              dibayar, diskusi dengan mentor terbuka di halaman pesanan.
            </DialogDescription>
            {/* penanda langkah: dua bagian sama lebar dengan garis progres */}
            <ol className='mt-4 grid grid-cols-2 gap-3'>
              {(
                [
                  ['service', 'Pilih layanan'],
                  ['details', 'Detail pesanan'],
                ] as const
              ).map(([value, label], index) => {
                const active = step === value
                const done = step === 'details' && value === 'service'
                return (
                  <li
                    key={value}
                    aria-current={active ? 'step' : undefined}
                    className='grid gap-2'
                  >
                    <span
                      className={cn(
                        'h-1 rounded-full bg-muted transition-colors',
                        (active || done) && 'bg-primary'
                      )}
                    />
                    <span className='flex items-center gap-1.5 text-xs'>
                      <span className='text-muted-foreground'>
                        Langkah {index + 1}
                      </span>
                      <span
                        className={cn(
                          'text-muted-foreground',
                          (active || done) && 'font-medium text-foreground'
                        )}
                      >
                        {label}
                      </span>
                      {done && (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          className='size-3.5 text-emerald-600'
                        />
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>
          </DialogHeader>

          <div className='min-h-0 flex-1 overflow-y-auto px-6 py-5'>
            {step === 'service' ? (
              <div className='grid gap-4'>
                {!lockCategory && (
                  <div className='grid grid-cols-3 gap-1 rounded-sm bg-muted p-1'>
                    {SERVICE_CATEGORIES.map((item) => (
                      <button
                        key={item.value}
                        type='button'
                        aria-pressed={activeCategory === item.value}
                        onClick={() => {
                          setCategory(item.value)
                          if (selected?.category !== item.value)
                            setServiceId('')
                        }}
                        className={cn(
                          'flex h-9 items-center justify-center gap-1.5 rounded-[6px] px-2 text-xs text-muted-foreground transition-colors hover:text-foreground sm:text-sm',
                          activeCategory === item.value &&
                            'bg-background font-medium text-foreground shadow-xs'
                        )}
                      >
                        <HugeiconsIcon
                          icon={item.icon}
                          className='hidden size-4 shrink-0 sm:block'
                        />
                        <span className='truncate'>
                          {CATEGORY_LABELS[item.value]}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <p className='text-sm text-muted-foreground'>
                  {categoryMeta.desc}
                </p>
                {services.some(
                  (s) =>
                    s.category === activeCategory && unpaidByService.has(s.id)
                ) && (
                  <p className='rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'>
                    Layanan yang masih menunggu pembayaran belum bisa dipesan
                    lagi. Selesaikan pembayarannya dulu di Dashboard atau
                    Layanan Saya.
                  </p>
                )}
                <div
                  role='radiogroup'
                  aria-label='Layanan'
                  className='grid gap-2 sm:grid-cols-2'
                >
                  {isLoading
                    ? Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className='h-24 rounded-sm' />
                      ))
                    : services
                        .filter((s) => s.category === activeCategory)
                        .map((service) => {
                          const checked = String(service.id) === serviceId
                          const blocked = unpaidByService.get(service.id)
                          return (
                            <button
                              key={service.id}
                              type='button'
                              role='radio'
                              aria-checked={checked}
                              aria-disabled={Boolean(blocked)}
                              onClick={() =>
                                !blocked && setServiceId(String(service.id))
                              }
                              onDoubleClick={() => {
                                if (blocked) return
                                setServiceId(String(service.id))
                                setStep('details')
                              }}
                              className={cn(
                                'relative flex flex-col rounded-sm border bg-card p-3 text-start transition-colors hover:border-foreground/25',
                                checked &&
                                  'border-sky-500 bg-sky-50/60 ring-1 ring-sky-500 hover:border-sky-500 dark:bg-sky-950/30',
                                blocked &&
                                  'cursor-not-allowed bg-muted/40 hover:border-border'
                              )}
                            >
                              <span className='flex items-start justify-between gap-2'>
                                <span className='text-sm font-medium'>
                                  {service.name}
                                </span>
                                <span
                                  className={cn(
                                    'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border',
                                    checked &&
                                      'border-sky-500 bg-sky-500 text-white'
                                  )}
                                >
                                  {checked && (
                                    <HugeiconsIcon
                                      icon={Tick02Icon}
                                      className='size-3'
                                    />
                                  )}
                                </span>
                              </span>
                              <span className='mt-1 line-clamp-2 flex-1 text-xs text-muted-foreground'>
                                {service.description}
                              </span>
                              {blocked ? (
                                <span className='mt-2 text-xs font-medium text-amber-700 dark:text-amber-400'>
                                  Menunggu pembayaran {blocked.code}
                                </span>
                              ) : (
                                <span className='mt-2 text-sm font-semibold tabular-nums'>
                                  {formatRupiah(service.price)}
                                  <span className='text-xs font-normal text-muted-foreground'>
                                    {' '}
                                    per {service.unit}
                                  </span>
                                </span>
                              )}
                            </button>
                          )
                        })}
                </div>
              </div>
            ) : (
              <div className='grid gap-5'>
                {selected && (
                  <div className='flex items-center gap-3 rounded-sm border bg-muted/40 p-3'>
                    <span className='flex size-10 shrink-0 items-center justify-center rounded-sm bg-background text-muted-foreground ring-1 ring-border'>
                      <HugeiconsIcon
                        icon={categoryMeta.icon}
                        className='size-5'
                      />
                    </span>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate font-medium'>{selected.name}</p>
                      <p className='text-xs text-muted-foreground'>
                        {CATEGORY_LABELS[selected.category]} · mulai{' '}
                        {formatRupiah(selected.price)} per {selected.unit}
                      </p>
                    </div>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='bg-background'
                      onClick={() => setStep('service')}
                    >
                      Ganti
                    </Button>
                  </div>
                )}

                <div className='grid gap-2'>
                  <label htmlFor='order-notes' className='text-sm font-medium'>
                    Ceritakan kebutuhan Anda{' '}
                    <span className='font-normal text-muted-foreground'>
                      (opsional)
                    </span>
                  </label>
                  <Textarea
                    id='order-notes'
                    rows={4}
                    maxLength={2000}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder={categoryMeta.notesHint}
                    className='resize-none'
                  />
                </div>

                <div className='grid gap-2'>
                  <span className='text-sm font-medium'>
                    Lampiran{' '}
                    <span className='font-normal text-muted-foreground'>
                      (opsional)
                    </span>
                  </span>
                  {file ? (
                    <div className='flex items-center gap-3 rounded-sm border p-3'>
                      <FileIcon name={file.name} />
                      <span className='min-w-0 flex-1'>
                        <span className='block truncate text-sm font-medium'>
                          {file.name}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {formatBytes(file.size)}
                        </span>
                      </span>
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => setFile(null)}
                      >
                        Hapus
                      </Button>
                    </div>
                  ) : (
                    <label
                      htmlFor='order-file'
                      onDragOver={(event) => {
                        event.preventDefault()
                        setDragging(true)
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(event) => {
                        event.preventDefault()
                        setDragging(false)
                        pickFile(event.dataTransfer.files[0])
                      }}
                      className={cn(
                        'flex cursor-pointer flex-col items-center gap-1 rounded-sm border border-dashed px-4 py-6 text-center transition-colors hover:bg-muted/40',
                        dragging &&
                          'border-sky-500 bg-sky-50/60 dark:bg-sky-950/30'
                      )}
                    >
                      <span className='mb-1 flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                        <HugeiconsIcon
                          icon={CloudUploadIcon}
                          className='size-5'
                        />
                      </span>
                      <span className='text-sm font-medium'>
                        Klik atau seret file ke sini
                      </span>
                      <span className='text-xs text-muted-foreground'>
                        Draf proposal, skala, atau data penelitian. Maksimal 10
                        MB.
                      </span>
                      <input
                        id='order-file'
                        type='file'
                        accept={ACCEPTED_FILES}
                        className='sr-only'
                        onChange={(event) => {
                          pickFile(event.target.files?.[0])
                          event.target.value = ''
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className='border-t px-6 py-4'>
            {step === 'service' ? (
              <>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => close(false)}
                >
                  Batal
                </Button>
                <Button
                  type='button'
                  disabled={!serviceId}
                  onClick={() => setStep('details')}
                >
                  Lanjut
                </Button>
              </>
            ) : (
              <>
                <Button
                  type='button'
                  variant='outline'
                  disabled={pending}
                  onClick={() => setStep('service')}
                >
                  Kembali
                </Button>
                <Button type='submit' disabled={!serviceId || pending}>
                  {pending && <Spinner />}
                  Pesan Sekarang
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
