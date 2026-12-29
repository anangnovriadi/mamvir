import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useBookSession } from '@/features/schedules/data/schedules-api'
import { SlotPicker } from './slot-picker'

type Props = {
  order: { orderId: string; code: string; serviceName: string }
  onClose: () => void
}

/** User memilih salah satu jam yang dibuka admin setelah pesanan Tutoring lunas. */
export function BookSessionDialog({ order, onClose }: Props) {
  const book = useBookSession()
  const queryClient = useQueryClient()
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [notes, setNotes] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!startsAt) return
    try {
      await book.mutateAsync({
        orderId: order.orderId,
        startsAt,
        notes: notes.trim() || undefined,
      })
      toast.success('Sesi terjadwal. Mentor akan menambahkan link Google Meet.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memilih jadwal sesi.'))
      // jam bisa saja baru diambil mahasiswa lain: muat ulang pilihan
      setStartsAt(null)
      void queryClient.invalidateQueries({ queryKey: ['schedules', 'slots'] })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>Pilih Jadwal Sesi</DialogTitle>
            <DialogDescription>
              {order.serviceName} ({order.code}). Pilih salah satu jam yang
              tersedia. Sesi berlangsung 60 menit lewat Google Meet.
            </DialogDescription>
          </DialogHeader>

          <SlotPicker value={startsAt} onChange={setStartsAt} />

          <div className='grid gap-2'>
            <label htmlFor='book-notes' className='text-sm font-medium'>
              Topik yang ingin dibahas{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <Textarea
              id='book-notes'
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder='Contoh: latihan menjawab pertanyaan penguji tentang metode penelitian.'
              className='resize-none'
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button type='submit' disabled={!startsAt || book.isPending}>
              {book.isPending && <Spinner />}
              Simpan Jadwal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
