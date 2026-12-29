import { CheckmarkCircle02Icon, CircleIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { PASSWORD_RULES } from '@/lib/password-rules'
import { cn } from '@/lib/utils'

const LEVELS = [
  { label: 'Lemah', bar: 'bg-destructive' },
  { label: 'Lemah', bar: 'bg-destructive' },
  { label: 'Sedang', bar: 'bg-amber-500' },
  { label: 'Hampir kuat', bar: 'bg-amber-500' },
  { label: 'Kuat', bar: 'bg-emerald-500' },
]

/** Indikator kekuatan dan syarat kata sandi yang tercentang saat mengetik. */
export function PasswordChecklist({ value }: { value: string }) {
  const passed = PASSWORD_RULES.filter((rule) => rule.test(value)).length
  const level = LEVELS[passed]

  return (
    <div className='grid gap-2'>
      <div className='flex items-center gap-2'>
        <div className='grid flex-1 grid-cols-4 gap-1'>
          {PASSWORD_RULES.map((rule, index) => (
            <span
              key={rule.label}
              className={cn(
                'h-1 rounded-full bg-muted transition-colors',
                value && index < passed && level.bar
              )}
            />
          ))}
        </div>
        {value && (
          <span className='w-20 text-end text-xs text-muted-foreground'>
            {level.label}
          </span>
        )}
      </div>
      <ul className='grid gap-1 sm:grid-cols-2'>
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(value)
          return (
            <li
              key={rule.label}
              className={cn(
                'flex items-center gap-1.5 text-xs text-muted-foreground transition-colors',
                ok && 'text-emerald-700 dark:text-emerald-400'
              )}
            >
              <HugeiconsIcon
                icon={ok ? CheckmarkCircle02Icon : CircleIcon}
                className='size-3.5 shrink-0'
              />
              {rule.label}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
