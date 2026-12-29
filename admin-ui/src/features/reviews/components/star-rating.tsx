import { useState } from 'react'
import { StarIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'

const LABELS = ['', 'Kurang', 'Cukup', 'Baik', 'Sangat baik', 'Luar biasa']

/** Bintang 1 sampai 5; dengan onChange menjadi input, tanpa itu hanya tampilan. */
export function StarRating({
  value,
  onChange,
  size = 'sm',
  showLabel = false,
}: {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'lg'
  showLabel?: boolean
}) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  const iconSize = size === 'lg' ? 'size-8' : 'size-4'

  return (
    <div className='flex items-center gap-2'>
      <div
        role={onChange ? 'radiogroup' : 'img'}
        aria-label={`${value} dari 5 bintang`}
        className='flex items-center gap-0.5'
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= shown
          const icon = (
            <HugeiconsIcon
              icon={StarIcon}
              className={cn(
                iconSize,
                'transition-colors',
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-muted-foreground/40'
              )}
            />
          )
          return onChange ? (
            <button
              key={star}
              type='button'
              role='radio'
              aria-checked={star === value}
              aria-label={`${star} bintang, ${LABELS[star]}`}
              onMouseEnter={() => setHover(star)}
              onClick={() => onChange(star)}
              className='rounded-sm p-0.5 transition-transform hover:scale-110'
            >
              {icon}
            </button>
          ) : (
            <span key={star}>{icon}</span>
          )
        })}
      </div>
      {showLabel && shown > 0 && (
        <span className='text-sm font-medium text-muted-foreground'>
          {LABELS[shown]}
        </span>
      )}
    </div>
  )
}
