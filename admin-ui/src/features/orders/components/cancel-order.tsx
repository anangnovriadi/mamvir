import { useState } from 'react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { useCancelOrder } from '../data/orders-api'

type Props = { order: { id: string; code: string; serviceName: string } }

/** Tautan kecil di detail pesanan: user membatalkan pesanan yang belum dibayar. */
export function CancelOrder({ order }: Props) {
  const cancel = useCancelOrder(order.id)
  const [open, setOpen] = useState(false)

  async function confirm() {
    try {
      await cancel.mutateAsync()
      toast.success('Pesanan dibatalkan.')
      setOpen(false)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Pesanan belum bisa dibatalkan.'))
    }
  }

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className='mt-2 w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-destructive hover:underline'
      >
        Batalkan pesanan
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title='Batalkan Pesanan'
        desc={`Pesanan ${order.serviceName} (${order.code}) dan tagihannya akan dibatalkan. Anda bisa memesan lagi kapan saja.`}
        cancelBtnText='Kembali'
        confirmText='Batalkan Pesanan'
        destructive
        isLoading={cancel.isPending}
        handleConfirm={confirm}
        className='sm:max-w-sm'
      />
    </>
  )
}
