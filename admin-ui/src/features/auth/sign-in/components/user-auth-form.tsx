import { useState } from 'react'
import { z } from 'zod'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { type AuthSession, useAuthStore } from '@/stores/auth-store'
import { api, getApiErrorMessage } from '@/lib/api'
import { redirectTarget } from '@/lib/redirect'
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
import { PasswordInput } from '@/components/password-input'
import { GoogleAuth } from '../../google-auth'

const formSchema = z.object({
  email: z.email({
    error: (iss) =>
      iss.input === '' ? 'Silakan masukkan email Anda.' : undefined,
  }),
  // aturan panjang hanya saat daftar, di sini cukup wajib diisi
  password: z.string().min(1, 'Silakan masukkan kata sandi Anda.'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  // keep the submit button disabled until every field has a value
  const values = useWatch({ control: form.control })
  const isFilled = Object.values(values).every((v) => String(v).trim() !== '')

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    try {
      const { data: session } = await api.post<AuthSession>('/auth/login', data)
      auth.setSession(session)
      // kembali ke halaman sebelumnya, atau ke dashboard
      navigate(redirectTarget(redirectTo))
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal masuk. Silakan coba lagi.'))
    } finally {
      setIsLoading(false)
    }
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
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  className='h-10'
                  placeholder='Masukkan email Anda'
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Kata Sandi</FormLabel>
              <FormControl>
                <PasswordInput
                  className='[&_input]:h-10'
                  placeholder='Masukkan kata sandi'
                  {...field}
                />
              </FormControl>
              <FormMessage />
              <Link
                to='/forgot-password'
                className='absolute inset-e-0 -top-0.5 text-sm font-medium text-foreground underline-offset-4 hover:underline'
              >
                Lupa kata sandi?
              </Link>
            </FormItem>
          )}
        />
        <Button
          className='mt-1 h-10 auth-primary'
          disabled={!isFilled || isLoading}
        >
          {isLoading && <Spinner />}
          Masuk
        </Button>

        <GoogleAuth disabled={isLoading} redirectTo={redirectTo} />
      </form>
    </Form>
  )
}
