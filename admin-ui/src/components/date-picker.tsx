import { useState } from 'react'
import { addYears, format, startOfYear } from 'date-fns'
import { Calendar01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id } from 'date-fns/locale'
import { type Matcher } from 'react-day-picker'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

type DatePickerProps = {
  selected: Date | undefined
  onSelect: (date: Date | undefined) => void
  placeholder?: string
  /** Tanggal yang tidak bisa dipilih (react-day-picker Matcher). */
  disabled?: Matcher | Matcher[]
  /** Tampilkan tombol hapus untuk kolom opsional. */
  clearable?: boolean
  id?: string
  className?: string
}

// rentang dropdown bulan dan tahun; tanpa ini react-day-picker berhenti di akhir tahun berjalan
const START_MONTH = new Date(1950, 0)
const endMonth = () => startOfYear(addYears(new Date(), 6))

/** Pilih tanggal dengan kalender (react-day-picker), dipakai di semua form. */
export function DatePicker({
  selected,
  onSelect,
  placeholder = 'Pilih tanggal',
  disabled,
  clearable,
  id: inputId,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('relative w-full', className)}>
        <PopoverTrigger asChild>
          <Button
            id={inputId}
            type='button'
            variant='outline'
            data-empty={!selected}
            className='w-full justify-start gap-2 text-start font-normal data-[empty=true]:text-muted-foreground'
          >
            <HugeiconsIcon
              icon={Calendar01Icon}
              className='size-4 text-muted-foreground'
            />
            {selected ? (
              format(selected, 'EEEE, d MMMM yyyy', { locale: id })
            ) : (
              <span>{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        {clearable && selected && (
          <button
            type='button'
            onClick={() => onSelect(undefined)}
            className='absolute inset-e-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground'
          >
            <HugeiconsIcon icon={Cancel01Icon} className='size-3.5' />
            <span className='sr-only'>Hapus tanggal</span>
          </button>
        )}
      </div>
      <PopoverContent className='w-auto p-0' align='start'>
        <Calendar
          mode='single'
          captionLayout='dropdown'
          startMonth={START_MONTH}
          endMonth={endMonth()}
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            onSelect(date)
            setOpen(false)
          }}
          disabled={disabled}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )
}
