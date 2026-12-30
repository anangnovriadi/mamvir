import { useState } from 'react'
import { z } from 'zod'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { toast } from 'sonner'
import { api, getApiErrorMessage } from '@/lib/api'
import { passwordProblem } from '@/lib/password-rules'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { PasswordInput } from '@/components/password-input'
import { AuthLayout } from '../auth-layout'
import {
  PasswordChecklist,
  PasswordMatchHint,
} from '../sign-up/components/password-checklist'

const route = getRouteApi('/(auth)/reset-password')

const formSchema = z
  .object({
    password: z.string().min(1, 'Masukkan password baru.'),
    confirm: z.string().min(1, 'Ulangi password baru.'),
  })
  .refine((data) => data.password === data.confirm, {
    message: 'Password tidak sama.',
    path: ['confirm'],
  })

/** Halaman dari tautan email: buat password baru. */
export function ResetPassword() {
  const { token = '' } = route.useSearch()
  const check = useQuery({
    queryKey: ['reset-password', token],
    queryFn: async () =>
      (
        await api.post<{ valid: boolean }>('/auth/reset-password/check', {
          token,
        })
      ).data.valid,
    enabled: Boolean(token),
    retry: false,
  })

  return (
    <AuthLayout
      title='Buat Password Baru'
      description='Gunakan password yang kuat dan berbeda dari akun lain.'
      footer={
        <>
          Sudah ingat kata sandi?{' '}
          <Link
            to='/login'
            className='font-medium text-foreground underline underline-offset-4'
          >
            Masuk
          </Link>
        </>
      }
    >
      {token && check.isLoading ? (
        <div className='grid gap-4'>
          <Skeleton className='h-10' />
          <Skeleton className='h-10' />
          <Skeleton className='h-10' />
        </div>
      ) : token && check.data ? (
        <ResetPasswordForm token={token} />
      ) : (
        <InvalidLink />
      )}
    </AuthLayout>
  )
}

function InvalidLink() {
  return (
    <div className='grid gap-5 text-center'>
      <div className='mx-auto flex size-12 items-center justify-center rounded-full bg-muted'>
        <HugeiconsIcon icon={Alert02Icon} className='size-6' />
      </div>
      <div className='grid gap-1.5'>
        <p className='font-medium'>Tautan tidak berlaku</p>
        <p className='text-sm text-muted-foreground'>
          Tautan sudah kedaluwarsa atau sudah dipakai. Minta tautan baru untuk
          mengatur ulang password.
        </p>
      </div>
      <Button asChild className='h-10 auth-primary'>
        <Link to='/forgot-password'>Minta Tautan Baru</Link>
      </Button>
    </div>
  )
}

function ResetPasswordForm({ token }: { token: string }) {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: '', confirm: '' },
  })
  const password = useWatch({ control: form.control, name: 'password' })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    const problem = passwordProblem(data.password, {})
    if (problem) {
      form.setError('password', { message: problem })
      return
    }
    setIsLoading(true)
    try {
      await api.post('/auth/reset-password', { token, password: data.password })
      toast.success('Password berhasil diubah. Silakan masuk.')
      navigate({ to: '/login', replace: true })
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan password.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='grid gap-5'>
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password Baru</FormLabel>
              <FormControl>
                <PasswordInput
                  className='h-10'
                  autoComplete='new-password'
                  placeholder='Masukkan password baru'
                  {...field}
                />
              </FormControl>
              <FormMessage />
              {password && <PasswordChecklist value={password} />}
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='confirm'
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>Ulangi Password Baru</FormLabel>
              <FormControl>
                <PasswordInput
                  className='h-10'
                  autoComplete='new-password'
                  placeholder='Ulangi password baru'
                  {...field}
                />
              </FormControl>
              <FormMessage />
              {!fieldState.error && (
                <PasswordMatchHint password={password} confirm={field.value} />
              )}
            </FormItem>
          )}
        />
        <Button className='mt-1 h-10 auth-primary' disabled={isLoading}>
          {isLoading && <Spinner />}
          Simpan Password
        </Button>
      </form>
    </Form>
  )
}
