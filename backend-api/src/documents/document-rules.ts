import { extname } from 'node:path';

/** Batas ukuran satu file: 10 MB. */
export const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

/** Jenis file yang umum untuk skripsi psikologi: naskah, data, olah data, gambar, arsip. */
const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.ppt',
  '.pptx',
  '.txt',
  '.png',
  '.jpg',
  '.jpeg',
  '.zip',
  '.rar',
  '.sav', // SPSS
  '.jasp', // JASP
  '.omv', // Jamovi
]);

/** Jenis file ditentukan dari ekstensi yang diizinkan, bukan dari laporan browser pengunggah. */
const MIME_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.csv': 'text/csv; charset=utf-8',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx':
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
};

export function documentMimeType(name: string) {
  return MIME_TYPES[documentExtension(name)] ?? 'application/octet-stream';
}

export function documentExtension(name: string) {
  return extname(name).toLowerCase();
}

export function isAllowedDocument(name: string) {
  return ALLOWED_EXTENSIONS.has(documentExtension(name));
}

export const ALLOWED_EXTENSIONS_LABEL = [...ALLOWED_EXTENSIONS].join(', ');
