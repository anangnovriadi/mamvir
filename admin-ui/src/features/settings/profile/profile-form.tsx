import { useEffect } from 'react'
import { z } from 'zod'
import { format } from 'date-fns'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { SquareLock02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { toast } from 'sonner'
import { type AuthUser } from '@/stores/auth-store'
import { getApiErrorMessage } from '@/lib/api'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { SettingRow } from '../components/setting-row'
import { useUpdateProfile } from './profile-api'

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Silakan masukkan nama lengkap Anda.')
    .max(100, 'Nama maksimal 100 karakter.'),
  // opsional; server merapikan menjadi format 62xxx
  phone: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^(\+?62|0)8[\d\s-]{7,15}$/.test(value),
      'Nomor WhatsApp tidak valid. Contoh: 081234567890'
    ),
})

/** 62812... ditampilkan sebagai 0812... agar mudah dikenali. */
const localPhone = (phone?: string | null) =>
  phone ? `0${phone.replace(/^62/, '')}` : ''

type ProfileValues = z.infer<typeof profileSchema>

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

export function ProfileForm({ profile }: { profile: AuthUser }) {
  const updateProfile = useUpdateProfile()

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profile.name, phone: localPhone(profile.phone) },
  })

  // isi ulang saat data profil dari server berubah
  useEffect(() => {
    form.reset({ name: profile.name, phone: localPhone(profile.phone) })
  }, [form, profile.name, profile.phone])

  async function onSubmit(values: ProfileValues) {
    try {
      await updateProfile.mutateAsync({
        name: values.name,
        phone: values.phone,
      })
      toast.success('Profil berhasil diperbarui.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan profil.'))
    }
  }

  const { isDirty } = form.formState
  const isSaving = updateProfile.isPending

  return (
    <div className='overflow-hidden rounded-sm border bg-card'>
      {/* ringkasan akun */}
      <div className='flex flex-wrap items-center gap-4 p-6'>
        <Avatar className='size-16'>
          <AvatarFallback className='text-xl font-medium text-muted-foreground'>
            {initials(profile.name)}
          </AvatarFallback>
        </Avatar>
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-2'>
            <h2 className='truncate text-lg font-semibold'>{profile.name}</h2>
            <Badge variant='secondary'>
              {profile.role === 'admin' ? 'Admin' : 'User'}
            </Badge>
          </div>
          <p className='truncate text-sm text-muted-foreground'>
            {profile.email}
          </p>
        </div>
        <div className='w-full text-sm sm:w-auto sm:text-end'>
          <p className='text-muted-foreground'>Bergabung</p>
          <p className='font-medium'>
            {format(new Date(profile.createdAt), 'd MMMM yyyy', {
              locale: localeId,
            })}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className='divide-y border-t'
        >
          <SettingRow
            label='Nama Lengkap'
            hint='Tampil di dashboard dan header.'
            htmlFor='profile-name'
          >
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input id='profile-name' autoComplete='name' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingRow>

          <SettingRow
            label='Nomor WhatsApp'
            hint={
              profile.role === 'admin'
                ? 'Opsional.'
                : 'Opsional, untuk dihubungi admin.'
            }
            htmlFor='profile-phone'
          >
            <FormField
              control={form.control}
              name='phone'
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      id='profile-phone'
                      type='tel'
                      inputMode='tel'
                      autoComplete='tel'
                      placeholder='081234567890'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingRow>

          <SettingRow
            label='Email'
            hint='Dipakai untuk masuk, tidak bisa diubah.'
            htmlFor='profile-email'
          >
            <div className='relative'>
              <Input
                id='profile-email'
                value={profile.email}
                readOnly
                disabled
                className='pe-9'
              />
              <HugeiconsIcon
                icon={SquareLock02Icon}
                className='pointer-events-none absolute inset-e-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
              />
            </div>
          </SettingRow>

          <div className='flex items-center justify-end gap-2 bg-muted/30 px-6 py-4'>
            <Button
              type='button'
              variant='ghost'
              disabled={!isDirty || isSaving}
              onClick={() => form.reset()}
            >
              Batal
            </Button>
            <Button type='submit' disabled={!isDirty || isSaving}>
              {isSaving && <Spinner />}
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
