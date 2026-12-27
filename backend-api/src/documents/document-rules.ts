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

export function documentExtension(name: string) {
  return extname(name).toLowerCase();
}

export function isAllowedDocument(name: string) {
  return ALLOWED_EXTENSIONS.has(documentExtension(name));
}

export const ALLOWED_EXTENSIONS_LABEL = [...ALLOWED_EXTENSIONS].join(', ');
