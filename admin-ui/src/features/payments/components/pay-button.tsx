import { useState } from 'react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { useCheckout } from '../data/payments-api'

type Props = Omit<React.ComponentProps<typeof Button>, 'onClick'> & {
  invoiceId: string
}

/** Membuka halaman bayar Midtrans (Virtual Account, QRIS, e-wallet, minimarket). */
export function PayButton({
  invoiceId,
  children = 'Bayar Sekarang',
  ...props
}: Props) {
  const checkout = useCheckout()
  // tetap memuat sampai browser pindah ke halaman Midtrans
  const [redirecting, setRedirecting] = useState(false)

  async function pay() {
    try {
      const { paymentUrl } = await checkout.mutateAsync(invoiceId)
      setRedirecting(true)
      window.location.assign(paymentUrl)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Halaman pembayaran belum bisa dibuka.')
      )
    }
  }

  return (
    <Button
      {...props}
      loading={checkout.isPending || redirecting}
      onClick={pay}
    >
      {children}
    </Button>
  )
}
