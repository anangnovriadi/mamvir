import { useState } from 'react'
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
import { RupiahInput } from '@/components/rupiah-input'
import { type Invoice, useUpdateInvoice } from '../data/invoices-api'

/** Dirender hanya saat ada tagihan yang diubah (pakai key=invoice.id). */
type Props = { invoice: Invoice; onClose: () => void }

/** Sesuaikan nominal tagihan (mis. jumlah sesi atau halaman sudah disepakati). */
export function AmountDialog({ invoice, onClose }: Props) {
  const update = useUpdateInvoice()
  const [amount, setAmount] = useState(invoice.amount)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    try {
      await update.mutateAsync({ id: invoice.id, amount })
      toast.success(`Nominal ${invoice.code} diperbarui.`)
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengubah nominal.'))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-sm'>
        <form onSubmit={save} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>Ubah Nominal</DialogTitle>
            <DialogDescription>
              {invoice.code} untuk {invoice.customer.name}. Sesuaikan dengan
              jumlah sesi, item, atau halaman yang disepakati.
            </DialogDescription>
          </DialogHeader>
          <RupiahInput
            autoFocus
            aria-label='Nominal tagihan'
            value={amount}
            onValueChange={(next) => setAmount(next ?? 0)}
          />
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button type='submit' disabled={!amount || update.isPending}>
              {update.isPending && <Spinner />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
