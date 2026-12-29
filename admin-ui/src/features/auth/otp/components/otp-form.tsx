import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { showSubmittedData } from '@/lib/show-submitted-data'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp'

const formSchema = z.object({
  otp: z
    .string()
    .min(6, 'Silakan masukkan kode 6 digit.')
    .max(6, 'Silakan masukkan kode 6 digit.'),
})

// each digit is its own box, all boxes share the card width
const slot =
  'h-12 flex-1 rounded-sm border text-base first:rounded-sm last:rounded-sm'

type OtpFormProps = React.HTMLAttributes<HTMLFormElement>

export function OtpForm({ className, ...props }: OtpFormProps) {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { otp: '' },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const otp = form.watch('otp')

  function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    showSubmittedData(data)

    setTimeout(() => {
      setIsLoading(false)
      navigate({ to: '/' })
    }, 1000)
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-5', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='otp'
          render={({ field }) => (
            <FormItem>
              <FormLabel className='sr-only'>Kode Sekali Pakai</FormLabel>
              <FormControl>
                <InputOTP maxLength={6} {...field} containerClassName='w-full'>
                  <InputOTPGroup className='w-full gap-2'>
                    <InputOTPSlot index={0} className={slot} />
                    <InputOTPSlot index={1} className={slot} />
                    <InputOTPSlot index={2} className={slot} />
                    <InputOTPSlot index={3} className={slot} />
                    <InputOTPSlot index={4} className={slot} />
                    <InputOTPSlot index={5} className={slot} />
                  </InputOTPGroup>
                </InputOTP>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          className='mt-1 h-10 auth-primary'
          disabled={otp.length < 6}
          loading={isLoading}
        >
          Verifikasi
        </Button>
      </form>
    </Form>
  )
}
