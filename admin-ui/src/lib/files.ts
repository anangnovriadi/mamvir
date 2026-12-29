import { api } from '@/lib/api'

/** 1536 -> "1,5 KB". */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })} ${units[unit]}`
}

export function fileExtension(name: string) {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).toUpperCase()
}

/** Ambil isi file dengan token login (link biasa tidak membawa header Authorization). */
export async function fetchDocumentBlob(id: string) {
  const { data } = await api.get<Blob>(`/documents/${id}/download`, {
    responseType: 'blob',
  })
  return data
}

export type PreviewKind =
  'image' | 'pdf' | 'table' | 'text' | 'docx' | 'sheet' | 'slides' | 'zip'

const PREVIEW_BY_EXTENSION: Record<string, PreviewKind> = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  pdf: 'pdf',
  csv: 'table',
  txt: 'text',
  docx: 'docx',
  xlsx: 'sheet',
  xls: 'sheet',
  pptx: 'slides',
  zip: 'zip',
}

/** Jenis pratinjau dari ekstensi; null jika browser belum bisa menampilkannya. */
export function previewKind(name: string): PreviewKind | null {
  return PREVIEW_BY_EXTENSION[fileExtension(name).toLowerCase()] ?? null
}

/** Alasan file tidak bisa dipratinjau, agar user tahu harus dibuka dengan apa. */
export function noPreviewReason(name: string) {
  switch (fileExtension(name).toLowerCase()) {
    case 'doc':
    case 'ppt':
      return 'Format Office lama belum bisa ditampilkan. Unduh lalu buka dengan Word atau PowerPoint.'
    case 'sav':
      return 'File SPSS dibuka dengan SPSS, JASP, atau jamovi.'
    case 'jasp':
      return 'File JASP dibuka dengan aplikasi JASP.'
    case 'omv':
      return 'File jamovi dibuka dengan aplikasi jamovi.'
    case 'rar':
      return 'Arsip RAR perlu diekstrak dulu setelah diunduh.'
    default:
      return 'Jenis file ini belum bisa ditampilkan di browser.'
  }
}

const blobUrls = new WeakMap<Blob, string>()

/**
 * Object URL yang stabil untuk satu blob. Tidak dicabut saat komponen di-unmount
 * agar gambar tidak rusak ketika efek dijalankan ulang (StrictMode, HMR).
 */
export function blobUrl(blob: Blob) {
  let url = blobUrls.get(blob)
  if (!url) {
    url = URL.createObjectURL(blob)
    blobUrls.set(blob, url)
  }
  return url
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export async function downloadDocument(id: string, name: string) {
  saveBlob(await fetchDocumentBlob(id), name)
}

/** Ekstensi yang diterima backend (sama dengan document-rules.ts). */
export const ACCEPTED_FILES =
  '.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.zip,.rar,.sav,.jasp,.omv'

export const MAX_FILE_SIZE = 10 * 1024 * 1024
