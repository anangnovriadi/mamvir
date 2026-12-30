import { useState } from 'react'
import { z } from 'zod'
import { AxiosError } from 'axios'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { type AuthSession, useAuthStore } from '@/stores/auth-store'
import { api, getApiErrorMessage } from '@/lib/api'
import { passwordProblem } from '@/lib/password-rules'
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
import { PasswordChecklist, PasswordMatchHint } from './password-checklist'

const formSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Silakan masukkan nama lengkap Anda.')
      .max(100, 'Nama maksimal 100 karakter.'),
    email: z.email({
      error: (iss) =>
        iss.input === '' ? 'Silakan masukkan email Anda.' : undefined,
    }),
    password: z.string().min(1, 'Silakan masukkan kata sandi Anda.'),
    confirmPassword: z.string().min(1, 'Silakan konfirmasi kata sandi Anda.'),
  })
  // kata sandi harus kuat, aturannya sama dengan API
  .superRefine((data, ctx) => {
    const problem = passwordProblem(data.password, {
      name: data.name,
      email: data.email,
    })
    if (problem)
      ctx.addIssue({ code: 'custom', message: problem, path: ['password'] })
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Kata sandi tidak cocok.',
    path: ['confirmPassword'],
  })

export function SignUpForm({
  className,
  redirectTo,
  ...props
}: React.HTMLAttributes<HTMLFormElement> & { redirectTo?: string }) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  // keep the submit button disabled until every field has a value
  const values = useWatch({ control: form.control })
  const isFilled = Object.values(values).every((v) => String(v).trim() !== '')

  async function onSubmit({
    name,
    email,
    password,
  }: z.infer<typeof formSchema>) {
    setIsLoading(true)
    try {
      const { data: session } = await api.post<AuthSession>('/auth/register', {
        name,
        email,
        password,
      })
      // akun baru langsung masuk
      auth.setSession(session)
      toast.success('Akun berhasil dibuat.')
      navigate(redirectTarget(redirectTo))
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'Gagal membuat akun. Silakan coba lagi.'
      )
      // email sudah dipakai: tampilkan di kolom email agar jelas apa yang perlu diubah
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('email', { message }, { shouldFocus: true })
      } else {
        toast.error(message)
      }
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
          name='name'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nama Lengkap</FormLabel>
              <FormControl>
                <Input
                  className='h-10'
                  placeholder='Masukkan nama lengkap Anda'
                  autoComplete='name'
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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
            <FormItem>
              <FormLabel>Kata Sandi</FormLabel>
              <FormControl>
                <PasswordInput
                  className='[&_input]:h-10'
                  placeholder='Buat kata sandi yang kuat'
                  autoComplete='new-password'
                  {...field}
                />
              </FormControl>
              <PasswordChecklist value={field.value} />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='confirmPassword'
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>Konfirmasi Kata Sandi</FormLabel>
              <FormControl>
                <PasswordInput
                  className='[&_input]:h-10'
                  placeholder='Ulangi kata sandi'
                  {...field}
                />
              </FormControl>
              <FormMessage />
              {!fieldState.error && (
                <PasswordMatchHint
                  password={values.password ?? ''}
                  confirm={field.value}
                />
              )}
            </FormItem>
          )}
        />
        <Button
          className='mt-1 h-10 auth-primary'
          disabled={!isFilled || isLoading}
        >
          {isLoading && <Spinner />}
          Buat Akun
        </Button>

        <GoogleAuth disabled={isLoading} redirectTo={redirectTo} />
      </form>
    </Form>
  )
}
