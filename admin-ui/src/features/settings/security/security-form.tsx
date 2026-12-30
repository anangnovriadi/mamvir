import { z } from 'zod'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import {
  PasswordChecklist,
  PasswordMatchHint,
} from '@/features/auth/sign-up/components/password-checklist'
import { SettingRow } from '../components/setting-row'

const schema = (hasPassword: boolean) =>
  z
    .object({
      currentPassword: z.string(),
      newPassword: z.string().min(1, 'Masukkan password baru.'),
      confirmPassword: z.string().min(1, 'Ulangi password baru.'),
    })
    .refine((data) => !hasPassword || data.currentPassword.length > 0, {
      message: 'Masukkan password saat ini.',
      path: ['currentPassword'],
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: 'Password baru tidak sama.',
      path: ['confirmPassword'],
    })

type Values = z.infer<ReturnType<typeof schema>>

/**
 * Ganti password; aturan kekuatan sama dengan saat daftar. Akun yang dibuat lewat Google
 * belum punya password, jadi membuat password pertama tanpa password saat ini.
 */
export function SecurityForm({ profile }: { profile: AuthUser }) {
  const hasPassword = profile.hasPassword !== false
  const queryClient = useQueryClient()
  const form = useForm<Values>({
    resolver: zodResolver(schema(hasPassword)),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })
  const change = useMutation({
    mutationFn: async (values: Values) =>
      api.post('/profile/password', {
        ...(hasPassword ? { currentPassword: values.currentPassword } : {}),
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
      toast.success(
        hasPassword ? 'Password berhasil diganti.' : 'Password berhasil dibuat.'
      )
      form.reset()
      // akun Google kini punya password: tampilkan form ganti password biasa
      if (!hasPassword)
        await queryClient.invalidateQueries({ queryKey: ['profile'] })
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          hasPassword ? 'Gagal mengganti password.' : 'Gagal membuat password.'
        )
      )
    }
  }

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      <div className='p-6'>
        <h2 className='text-lg font-semibold'>
          {hasPassword ? 'Ganti Password' : 'Buat Password'}
        </h2>
        <p className='text-sm text-muted-foreground'>
          {hasPassword
            ? 'Gunakan password yang kuat dan berbeda dari akun lain.'
            : 'Akun Anda terhubung dengan Google. Buat password agar bisa masuk juga dengan email.'}
        </p>
      </div>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className='divide-y border-t'
        >
          {hasPassword && (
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
          )}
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
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormControl>
                    <PasswordInput
                      id='confirm-password'
                      autoComplete='new-password'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                  {!fieldState.error && (
                    <PasswordMatchHint
                      password={newPassword}
                      confirm={field.value}
                    />
                  )}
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
              {hasPassword ? 'Ganti Password' : 'Buat Password'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
