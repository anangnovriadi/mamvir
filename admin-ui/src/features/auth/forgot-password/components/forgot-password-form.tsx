import { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { ArrowRight02Icon, MailOpen01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { api, getApiErrorMessage } from '@/lib/api'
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
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'

const formSchema = z.object({
  email: z.email({
    error: (iss) =>
      iss.input === '' ? 'Silakan masukkan email Anda.' : undefined,
  }),
})

/** Jeda sebelum tautan boleh dikirim ulang. */
const RESEND_SECONDS = 60

/** Minta tautan atur ulang password lewat email. */
export function ForgotPasswordForm({
  className,
  ...props
}: React.HTMLAttributes<HTMLFormElement>) {
  const [isLoading, setIsLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '' },
  })

  // keep the submit button disabled until every field has a value
  const values = useWatch({ control: form.control })
  const isFilled = Object.values(values).every((v) => String(v).trim() !== '')

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  async function send(email: string) {
    setIsLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSentTo(email)
      setCooldown(RESEND_SECONDS)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengirim email.'))
    } finally {
      setIsLoading(false)
    }
  }

  // jawaban server sama untuk email terdaftar atau tidak, jadi pesannya juga netral
  if (sentTo) {
    return (
      <div className={cn('grid gap-5 text-center', className)}>
        <div className='mx-auto flex size-12 items-center justify-center rounded-full bg-muted'>
          <HugeiconsIcon icon={MailOpen01Icon} className='size-6' />
        </div>
        <div className='grid gap-1.5'>
          <p className='font-medium'>Cek email Anda</p>
          <p className='text-sm text-muted-foreground'>
            Bila <span className='font-medium text-foreground'>{sentTo}</span>{' '}
            terdaftar, tautan atur ulang password sudah kami kirim. Tautan
            berlaku 30 menit. Cek juga folder Spam.
          </p>
        </div>
        <Button
          variant='outline'
          className='h-10'
          disabled={cooldown > 0 || isLoading}
          onClick={() => send(sentTo)}
        >
          {isLoading && <Spinner />}
          {cooldown > 0 ? `Kirim ulang dalam ${cooldown} detik` : 'Kirim Ulang'}
        </Button>
        <button
          type='button'
          className='text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
          onClick={() => {
            setSentTo(null)
            form.reset()
          }}
        >
          Pakai email lain
        </button>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) => send(data.email))}
        className={cn('grid gap-5', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  className='h-10'
                  type='email'
                  autoComplete='email'
                  placeholder='Masukkan email Anda'
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          className='mt-1 h-10 auth-primary'
          disabled={!isFilled || isLoading}
        >
          Kirim Tautan
          {isLoading ? <Spinner /> : <HugeiconsIcon icon={ArrowRight02Icon} />}
        </Button>
        <p className='text-center text-sm text-muted-foreground'>
          Akun dibuat dengan Google?{' '}
          <Link
            to='/login'
            className='font-medium text-foreground underline underline-offset-4'
          >
            Masuk dengan Google
          </Link>
        </p>
      </form>
    </Form>
  )
}
