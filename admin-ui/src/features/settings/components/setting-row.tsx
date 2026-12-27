/** Satu baris pengaturan: label dan keterangan di kiri, isian di kanan. */
export function SettingRow({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className='grid gap-3 px-6 py-5 md:grid-cols-[280px_1fr] md:gap-8'>
      <div>
        <label htmlFor={htmlFor} className='text-sm font-medium'>
          {label}
        </label>
        {hint && <p className='mt-0.5 text-sm text-muted-foreground'>{hint}</p>}
      </div>
      <div className='min-w-0'>{children}</div>
    </div>
  )
}
