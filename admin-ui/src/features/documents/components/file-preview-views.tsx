import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Folder01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { id as localeId } from 'date-fns/locale'
import { formatBytes } from '@/lib/files'
import { cn } from '@/lib/utils'
import { FileIcon } from './file-icon'

// cukup untuk pratinjau; file utuh tetap bisa diunduh
const MAX_ROWS = 300
const MAX_TEXT = 200_000

type ViewProps = { blob: Blob; onError: (message: string) => void }

export function PdfView({ blob, name }: { blob: Blob; name: string }) {
  // tipe harus application/pdf agar browser memakai viewer PDF bawaan
  const [url] = useState(() =>
    URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
  )
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return (
    <iframe
      // tanpa panel thumbnail agar halaman lebih lega
      src={`${url}#navpanes=0`}
      title={name}
      className='min-h-0 flex-1 bg-background'
    />
  )
}

export function TextView({ blob }: { blob: Blob }) {
  const [text, setText] = useState('')
  useEffect(() => {
    blob.text().then((value) => setText(value.slice(0, MAX_TEXT)))
  }, [blob])
  return (
    <pre className='min-h-0 flex-1 overflow-auto bg-background p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap'>
      {text}
    </pre>
  )
}

/** Baris CSV sederhana: dipisah koma atau titik koma, tanda kutip dibuang. */
function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '')
  const first = lines[0] ?? ''
  const delimiter =
    first.split(';').length > first.split(',').length ? ';' : ','
  return lines.map((line) =>
    line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ''))
  )
}

export function CsvView({ blob }: { blob: Blob }) {
  const [rows, setRows] = useState<string[][] | null>(null)
  useEffect(() => {
    blob.text().then((value) => setRows(parseCsv(value.slice(0, MAX_TEXT))))
  }, [blob])
  if (!rows) return null
  return <GridTable rows={rows} />
}

/** Tabel data dengan baris pertama sebagai judul kolom. */
function GridTable({ rows }: { rows: (string | number)[][] }) {
  const [head = [], ...body] = rows
  const width = Math.max(head.length, ...body.map((row) => row.length))
  return (
    <div className='min-h-0 flex-1 overflow-auto bg-background'>
      <table className='w-full text-sm'>
        <thead className='sticky top-0 bg-muted'>
          <tr>
            {Array.from({ length: width }, (_, index) => (
              <th
                key={index}
                className='border-b px-3 py-2 text-start font-medium whitespace-nowrap'
              >
                {head[index] ?? ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.slice(0, MAX_ROWS).map((row, rowIndex) => (
            <tr key={rowIndex} className='border-b last:border-b-0'>
              {Array.from({ length: width }, (_, index) => (
                <td
                  key={index}
                  className='px-3 py-1.5 whitespace-nowrap tabular-nums'
                >
                  {row[index] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {body.length > MAX_ROWS && (
        <p className='border-t px-3 py-2 text-xs text-muted-foreground'>
          Menampilkan {MAX_ROWS} dari {body.length} baris. Unduh untuk melihat
          semuanya.
        </p>
      )}
    </div>
  )
}

/** Excel: setiap sheet jadi tab di bawah, seperti di aplikasinya. */
export function SheetView({ blob, onError }: ViewProps) {
  const [sheets, setSheets] = useState<
    { name: string; rows: (string | number)[][] }[] | null
  >(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([import('xlsx'), blob.arrayBuffer()])
      .then(([XLSX, buffer]) => {
        const book = XLSX.read(buffer, { dense: true })
        const parsed = book.SheetNames.map((name) => ({
          name,
          rows: XLSX.utils.sheet_to_json<(string | number)[]>(
            book.Sheets[name],
            { header: 1, defval: '', raw: false }
          ),
        }))
        if (!cancelled) setSheets(parsed)
      })
      .catch(() => !cancelled && onError('File Excel tidak bisa dibaca.'))
    return () => {
      cancelled = true
    }
  }, [blob, onError])

  if (!sheets) return null
  const sheet = sheets[active]
  return (
    <>
      {sheet && sheet.rows.length > 0 ? (
        <GridTable rows={sheet.rows} />
      ) : (
        <p className='flex flex-1 items-center justify-center text-sm text-muted-foreground'>
          Sheet ini kosong.
        </p>
      )}
      {sheets.length > 1 && (
        <div className='flex gap-1 overflow-x-auto border-t bg-background px-2 py-1.5'>
          {sheets.map((item, index) => (
            <button
              key={item.name}
              type='button'
              onClick={() => setActive(index)}
              className={cn(
                'rounded-sm px-3 py-1 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                index === active && 'bg-muted font-medium text-foreground'
              )}
            >
              {item.name}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

/** Word (.docx) dirender sebagai halaman, mirip tampilan di Word. */
export function DocxView({ blob, onError }: ViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const container = ref.current
    if (!container) return
    let cancelled = false
    import('docx-preview')
      .then(({ renderAsync }) =>
        renderAsync(blob, container, undefined, {
          inWrapper: true,
          ignoreLastRenderedPageBreak: true,
        })
      )
      .catch(() => !cancelled && onError('File Word tidak bisa dibaca.'))
    return () => {
      cancelled = true
      container.replaceChildren()
    }
  }, [blob, onError])
  return (
    <div
      ref={ref}
      className='min-h-0 flex-1 overflow-auto [&_.docx-wrapper]:bg-transparent! [&_.docx-wrapper]:p-6! [&_.docx-wrapper>section.docx]:mb-6! [&_.docx-wrapper>section.docx]:rounded-sm [&_.docx-wrapper>section.docx]:shadow-xs!'
    />
  )
}

/** PowerPoint (.pptx): semua slide berurutan ke bawah. */
export function SlidesView({ blob, onError }: ViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const container = ref.current
    if (!container) return
    let cancelled = false
    let destroy: (() => void) | undefined
    // lebar slide mengikuti dialog, rasio 16:9
    const width = Math.min(container.clientWidth - 48, 960)
    Promise.all([import('pptx-preview'), blob.arrayBuffer()])
      .then(([{ init }, buffer]) => {
        if (cancelled) return
        const previewer = init(container, {
          width,
          height: Math.round((width * 9) / 16),
          mode: 'list',
        })
        destroy = () => previewer.destroy()
        return previewer.preview(buffer)
      })
      .catch(() => !cancelled && onError('File PowerPoint tidak bisa dibaca.'))
    return () => {
      cancelled = true
      destroy?.()
      container.replaceChildren()
    }
  }, [blob, onError])
  return (
    <div
      ref={ref}
      className='min-h-0 flex-1 overflow-auto py-6 [&>div]:mx-auto [&>div]:bg-transparent!'
    />
  )
}

type ZipEntry = { name: string; dir: boolean; size: number | null; date: Date }

/** ZIP: daftar isi arsip tanpa mengekstrak. */
export function ZipView({ blob, onError }: ViewProps) {
  const [entries, setEntries] = useState<ZipEntry[] | null>(null)
  useEffect(() => {
    let cancelled = false
    import('jszip')
      .then(({ default: JSZip }) => JSZip.loadAsync(blob))
      .then((zip) => {
        const list: ZipEntry[] = Object.values(zip.files).map((entry) => ({
          name: entry.name,
          dir: entry.dir,
          // ukuran asli tidak ada di API publik jszip, ambil dari metadata jika ada
          size:
            (entry as unknown as { _data?: { uncompressedSize?: number } })
              ._data?.uncompressedSize ?? null,
          // ZIP menyimpan jam lokal tanpa zona waktu; jszip membacanya sebagai UTC
          date: new Date(
            entry.date.getUTCFullYear(),
            entry.date.getUTCMonth(),
            entry.date.getUTCDate()
          ),
        }))
        list.sort((a, b) => a.name.localeCompare(b.name))
        if (!cancelled) setEntries(list)
      })
      .catch(() => !cancelled && onError('Arsip ZIP tidak bisa dibaca.'))
    return () => {
      cancelled = true
    }
  }, [blob, onError])

  if (!entries) return null
  const files = entries.filter((entry) => !entry.dir)
  return (
    <div className='min-h-0 flex-1 overflow-auto bg-background'>
      <p className='border-b px-4 py-2 text-xs text-muted-foreground'>
        {files.length} file di dalam arsip
      </p>
      <ul className='divide-y'>
        {entries.map((entry) => (
          <li key={entry.name} className='flex items-center gap-3 px-4 py-2'>
            {entry.dir ? (
              <span className='flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={Folder01Icon} className='size-4' />
              </span>
            ) : (
              <FileIcon name={entry.name} />
            )}
            <span className='min-w-0 flex-1 truncate text-sm'>
              {entry.name}
            </span>
            <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
              {entry.size !== null && !entry.dir && formatBytes(entry.size)}
            </span>
            <span className='hidden shrink-0 text-xs text-muted-foreground sm:block'>
              {format(entry.date, 'd MMM yyyy', { locale: localeId })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
