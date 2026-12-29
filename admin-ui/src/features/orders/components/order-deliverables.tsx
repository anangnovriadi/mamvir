import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileAddIcon, SentIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { ACCEPTED_FILES, MAX_FILE_SIZE } from '@/lib/files'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { FileChip } from '@/features/documents/components/file-chip'
import {
  uploadDocument,
  useOrderDocuments,
} from '@/features/documents/data/documents-api'
import type { Order } from '../data/orders-api'

type Props = { order: Order; mode: 'user' | 'admin' }

/**
 * File hasil pengerjaan. Admin mengirimnya setelah Pembayaran Awal; user melihat namanya
 * dan baru bisa membuka setelah Pembayaran Akhir.
 */
export function OrderDeliverables({ order, mode }: Props) {
  const queryClient = useQueryClient()
  const { data: files, isLoading } = useOrderDocuments(order.id)
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const deliverables = (files ?? []).filter(
    (file) => file.source === 'deliverable'
  )
  const status = order.invoice?.status

  // status tagihan berubah (mis. Pembayaran Akhir masuk lewat notifikasi Midtrans):
  // muat ulang daftar file agar kunci ikut terbuka
  useEffect(() => {
    void queryClient.invalidateQueries({
      queryKey: ['documents', 'order', order.id],
    })
  }, [status, order.id, queryClient])
  const canSend =
    mode === 'admin' &&
    order.status !== 'cancelled' &&
    (status === 'partial' || status === 'paid')
  const locked = deliverables.some((file) => file.locked)

  async function send(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!picked.length) return
    const tooBig = picked.find((file) => file.size > MAX_FILE_SIZE)
    if (tooBig) {
      toast.error(`${tooBig.name} lebih dari 10 MB.`)
      return
    }
    setUploading(true)
    try {
      for (const file of picked) {
        await uploadDocument(order.id, file, 'deliverable')
      }
      toast.success(
        picked.length > 1
          ? `${picked.length} file hasil dikirim ke user.`
          : 'File hasil dikirim ke user.'
      )
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengirim file hasil.'))
    } finally {
      setUploading(false)
      void queryClient.invalidateQueries({ queryKey: ['documents'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    }
  }

  return (
    <div className='grid gap-2'>
      {isLoading ? (
        <Skeleton className='h-12 w-full' />
      ) : deliverables.length ? (
        deliverables.map((file) => (
          <FileChip key={file.id} file={file} className='max-w-none' />
        ))
      ) : (
        <p className='text-muted-foreground'>
          {mode === 'admin'
            ? status === 'unpaid'
              ? 'Bisa dikirim setelah Pembayaran Awal diterima.'
              : 'Belum ada file hasil.'
            : 'File hasil akan muncul di sini setelah dikirim admin.'}
        </p>
      )}
      {mode === 'user' && locked && (
        <p className='text-xs text-muted-foreground'>
          File terbuka setelah Pembayaran Akhir diterima.
        </p>
      )}
      {canSend && (
        <>
          <input
            ref={input}
            type='file'
            multiple
            accept={ACCEPTED_FILES}
            className='hidden'
            onChange={send}
          />
          <Button
            type='button'
            size='sm'
            variant='outline'
            loading={uploading}
            onClick={() => input.current?.click()}
          >
            <HugeiconsIcon
              icon={deliverables.length ? FileAddIcon : SentIcon}
              className='size-4'
            />
            {deliverables.length ? 'Tambah File Hasil' : 'Kirim Hasil'}
          </Button>
        </>
      )}
    </div>
  )
}
