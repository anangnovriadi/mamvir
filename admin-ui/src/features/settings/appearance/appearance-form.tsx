import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { SettingRow } from '../components/setting-row'

type ThemeOption = 'light' | 'dark'

/** Pratinjau kecil tampilan dashboard untuk tiap tema. */
function ThemePreview({ theme }: { theme: ThemeOption }) {
  const dark = theme === 'dark'
  const surface = dark ? 'bg-slate-800' : 'bg-white'
  const line = dark ? 'bg-slate-500' : 'bg-slate-200'
  return (
    <div
      className={cn(
        'flex gap-2 rounded-sm p-2',
        dark ? 'bg-slate-950' : 'bg-slate-100'
      )}
    >
      <div className={cn('w-8 space-y-1.5 rounded-sm p-1.5', surface)}>
        <div className={cn('h-1.5 rounded-full', line)} />
        <div className={cn('h-1.5 rounded-full', line)} />
        <div className={cn('h-1.5 rounded-full', line)} />
      </div>
      <div className='flex-1 space-y-2'>
        <div className={cn('space-y-1.5 rounded-sm p-2', surface)}>
          <div className={cn('h-1.5 w-1/2 rounded-full', line)} />
          <div className={cn('h-1.5 w-3/4 rounded-full', line)} />
        </div>
        <div
          className={cn('flex items-center gap-1.5 rounded-sm p-2', surface)}
        >
          <div className={cn('size-3 rounded-full', line)} />
          <div className={cn('h-1.5 flex-1 rounded-full', line)} />
        </div>
      </div>
    </div>
  )
}

export function AppearanceForm() {
  const { theme, setTheme } = useTheme()

  const themes: { value: ThemeOption; label: string }[] = [
    { value: 'light', label: 'Terang' },
    { value: 'dark', label: 'Gelap' },
  ]

  return (
    <div className='divide-y'>
      <SettingRow label='Tema' hint='Warna terang atau gelap untuk dashboard.'>
        <div
          role='radiogroup'
          aria-label='Tema'
          className='grid grid-cols-2 gap-4'
        >
          {themes.map((option) => {
            const active = theme === option.value
            return (
              <button
                key={option.value}
                type='button'
                role='radio'
                aria-checked={active}
                onClick={() => setTheme(option.value)}
                className={cn(
                  'rounded-sm border p-2 text-start transition-colors',
                  active
                    ? 'border-foreground ring-1 ring-foreground'
                    : 'hover:border-foreground/30'
                )}
              >
                <ThemePreview theme={option.value} />
                <span className='mt-2 flex items-center justify-between px-0.5 text-sm'>
                  <span className={cn(active && 'font-medium')}>
                    {option.label}
                  </span>
                  {active && (
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      className='size-4'
                    />
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </SettingRow>
    </div>
  )
}
