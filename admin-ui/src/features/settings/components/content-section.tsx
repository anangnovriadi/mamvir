type ContentSectionProps = {
  title: string
  desc: string
  children: React.JSX.Element
  /** Isi tanpa padding, untuk konten yang memakai SettingRow. */
  flush?: boolean
}

/** Kartu pengaturan dengan judul dan deskripsi, isi bisa digulir. */
export function ContentSection({
  title,
  desc,
  children,
  flush,
}: ContentSectionProps) {
  return (
    <div className='h-full w-full overflow-y-auto lg:pb-12'>
      <div className='overflow-hidden rounded-sm border bg-card'>
        <div className='border-b px-6 py-5'>
          <h2 className='text-base font-semibold'>{title}</h2>
          <p className='mt-0.5 text-sm text-muted-foreground'>{desc}</p>
        </div>
        {flush ? children : <div className='p-6 lg:max-w-2xl'>{children}</div>}
      </div>
    </div>
  )
}
