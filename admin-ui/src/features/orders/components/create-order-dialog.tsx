import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { ACCEPTED_FILES, MAX_FILE_SIZE, formatBytes } from '@/lib/files'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { uploadDocument } from '@/features/documents/data/documents-api'
import { CATEGORY_LABELS, formatRupiah } from '../data/labels'
import {
  type ServiceCategory,
  useCreateOrder,
  useServices,
} from '../data/orders-api'

type Props = { open: boolean; onOpenChange: (open: boolean) => void }

/** Form pemesanan layanan untuk mahasiswa. */
export function CreateOrderDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate()
  const { data: services = [], isLoading } = useServices()
  const createOrder = useCreateOrder()
  const [serviceId, setServiceId] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  const selected = services.find((s) => String(s.id) === serviceId)
  const categories = [
    ...new Set(services.map((s) => s.category)),
  ] as ServiceCategory[]

  function close(next: boolean) {
    if (!next) {
      setServiceId('')
      setNotes('')
      setFile(null)
    }
    onOpenChange(next)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!serviceId) return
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
              ' Anda bisa mengirimnya lewat diskusi.'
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

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className='sm:max-w-lg'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>Pesan Layanan</DialogTitle>
            <DialogDescription>
              Pilih layanan, lalu ceritakan kebutuhan Anda. Mentor akan
              menghubungi Anda lewat diskusi pesanan.
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-2'>
            <label htmlFor='order-service' className='text-sm font-medium'>
              Layanan
            </label>
            <Select value={serviceId} onValueChange={setServiceId}>
              <SelectTrigger id='order-service' className='w-full'>
                <SelectValue
                  placeholder={
                    isLoading ? 'Memuat layanan...' : 'Pilih layanan'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectGroup key={category}>
                    <SelectLabel>{CATEGORY_LABELS[category]}</SelectLabel>
                    {services
                      .filter((s) => s.category === category)
                      .map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            {selected && (
              <div className='rounded-sm border bg-muted/40 px-3 py-2 text-sm'>
                <p className='text-muted-foreground'>{selected.description}</p>
                <p className='mt-1 font-medium'>
                  Mulai {formatRupiah(selected.price)}{' '}
                  <span className='font-normal text-muted-foreground'>
                    per {selected.unit}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className='grid gap-2'>
            <label htmlFor='order-notes' className='text-sm font-medium'>
              Catatan{' '}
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
              placeholder='Contoh: topik skripsi tentang stres akademik, butuh bimbingan bagian metode.'
            />
          </div>

          <div className='grid gap-2'>
            <label htmlFor='order-file' className='text-sm font-medium'>
              Lampiran{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional, maks. 10 MB)
              </span>
            </label>
            {file ? (
              <div className='flex items-center justify-between gap-3 rounded-sm border px-3 py-2 text-sm'>
                <span className='min-w-0'>
                  <span className='block truncate font-medium'>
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
              <input
                id='order-file'
                type='file'
                accept={ACCEPTED_FILES}
                onChange={(event) => {
                  const picked = event.target.files?.[0] ?? null
                  if (picked && picked.size > MAX_FILE_SIZE) {
                    toast.error('Ukuran file maksimal 10 MB.')
                    event.target.value = ''
                    return
                  }
                  setFile(picked)
                }}
                className='block w-full cursor-pointer rounded-sm border border-dashed px-3 py-2.5 text-sm text-muted-foreground file:me-3 file:cursor-pointer file:rounded-sm file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:font-medium file:text-foreground'
              />
            )}
            <p className='text-xs text-muted-foreground'>
              Misalnya draf proposal, skala, atau data penelitian.
            </p>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => close(false)}
            >
              Batal
            </Button>
            <Button
              type='submit'
              disabled={!serviceId || createOrder.isPending || uploading}
            >
              {(createOrder.isPending || uploading) && <Spinner />}
              Pesan Sekarang
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
