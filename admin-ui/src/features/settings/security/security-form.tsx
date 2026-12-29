import { z } from 'zod'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { type AuthUser } from '@/stores/auth-store'
import { api, getApiErrorMessage } from '@/lib/api'
import { passwordProblem } from '@/lib/password-rules'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Spinner } from '@/components/ui/spinner'
import { PasswordInput } from '@/components/password-input'
import { PasswordChecklist } from '@/features/auth/sign-up/components/password-checklist'
import { SettingRow } from '../components/setting-row'

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Masukkan password saat ini.'),
    newPassword: z.string().min(1, 'Masukkan password baru.'),
    confirmPassword: z.string().min(1, 'Ulangi password baru.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Password baru tidak sama.',
    path: ['confirmPassword'],
  })

type Values = z.infer<typeof schema>

/** Ganti password; aturan kekuatan sama dengan saat daftar. */
export function SecurityForm({ profile }: { profile: AuthUser }) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })
  const change = useMutation({
    mutationFn: async (values: Values) =>
      api.post('/profile/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onError: () => {},
  })
  const newPassword = useWatch({ control: form.control, name: 'newPassword' })

  async function onSubmit(values: Values) {
    const problem = passwordProblem(values.newPassword, {
      name: profile.name,
      email: profile.email,
    })
    if (problem) {
      form.setError('newPassword', { message: problem })
      return
    }
    try {
      await change.mutateAsync(values)
      toast.success('Password berhasil diganti.')
      form.reset()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengganti password.'))
    }
  }

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='p-6'>
        <h2 className='text-lg font-semibold'>Ganti Password</h2>
        <p className='text-sm text-muted-foreground'>
          Gunakan password yang kuat dan berbeda dari akun lain.
        </p>
      </div>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className='divide-y border-t'
        >
          <SettingRow label='Password Saat Ini' htmlFor='current-password'>
            <FormField
              control={form.control}
              name='currentPassword'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <PasswordInput
                      id='current-password'
                      autoComplete='current-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingRow>
          <SettingRow
            label='Password Baru'
            hint='Minimal 8 karakter, huruf besar dan kecil, angka, dan simbol.'
            htmlFor='new-password'
          >
            <FormField
              control={form.control}
              name='newPassword'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <PasswordInput
                      id='new-password'
                      autoComplete='new-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                  {newPassword && <PasswordChecklist value={newPassword} />}
                </FormItem>
              )}
            />
          </SettingRow>
          <SettingRow label='Ulangi Password Baru' htmlFor='confirm-password'>
            <FormField
              control={form.control}
              name='confirmPassword'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <PasswordInput
                      id='confirm-password'
                      autoComplete='new-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingRow>
          <div className='flex items-center justify-end gap-2 bg-muted/30 px-6 py-4'>
            <Button
              type='button'
              variant='ghost'
              disabled={!form.formState.isDirty || change.isPending}
              onClick={() => form.reset()}
            >
              Batal
            </Button>
            <Button
              type='submit'
              disabled={!form.formState.isDirty || change.isPending}
            >
              {change.isPending && <Spinner />}
              Ganti Password
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
