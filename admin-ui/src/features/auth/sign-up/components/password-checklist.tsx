import { PASSWORD_RULES } from '@/lib/password-rules'
import { cn } from '@/lib/utils'

const LEVELS = [
  { label: 'Lemah', bar: 'bg-destructive', text: 'text-destructive' },
  { label: 'Lemah', bar: 'bg-destructive', text: 'text-destructive' },
  { label: 'Sedang', bar: 'bg-amber-500', text: 'text-amber-600' },
  { label: 'Hampir kuat', bar: 'bg-amber-500', text: 'text-amber-600' },
  {
    label: 'Kuat',
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
]

/** Indikator kekuatan kata sandi saat mengetik; syarat yang belum terpenuhi dijelaskan saat disimpan. */
export function PasswordChecklist({ value }: { value: string }) {
  const passed = PASSWORD_RULES.filter((rule) => rule.test(value)).length
  const level = LEVELS[passed]
  // minimal satu segmen menyala begitu ada isi, agar "Lemah" tetap terlihat
  const filled = Math.max(passed, 1)

  return (
    <div className='grid gap-1.5'>
      <div className='grid grid-cols-4 gap-1.5'>
        {PASSWORD_RULES.map((rule, index) => (
          <span
            key={rule.label}
            className={cn(
              'h-1 rounded-full bg-muted transition-colors duration-300',
              value && index < filled && level.bar
            )}
          />
        ))}
      </div>
      {value && (
        <p className='text-xs text-muted-foreground'>
          Kekuatan:{' '}
          <span className={cn('font-medium transition-colors', level.text)}>
            {level.label}
          </span>
        </p>
      )}
    </div>
  )
}

/**
 * Peringatan langsung saat konfirmasi tidak sama. Selama yang diketik masih awal dari
 * password, belum dianggap salah agar tidak muncul di tengah mengetik.
 */
export function PasswordMatchHint({
  password,
  confirm,
}: {
  password: string
  confirm: string
}) {
  if (!confirm) return null
  const mismatch =
    confirm.length >= password.length
      ? confirm !== password
      : !password.startsWith(confirm)
  if (!mismatch) return null
  return (
    <p className='text-sm text-destructive' role='alert'>
      Kata sandi tidak sama.
    </p>
  )
}
