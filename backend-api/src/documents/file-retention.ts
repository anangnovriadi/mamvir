import { IsNull, type Repository } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { DocumentSource } from './document-source.enum.js';
import type { Document } from './document.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Setiap file disimpan sekian hari sejak diunggah, lalu isinya dihapus otomatis. */
export const KEEP_DAYS = 30;

export const keepUntil = (from: Date) =>
  new Date(from.getTime() + KEEP_DAYS * DAY_MS);

/**
 * Batas simpan file yang baru diunggah. File hasil yang masih terkunci (Pembayaran Akhir belum
 * masuk) belum dihitung: hitung mundurnya mulai saat file itu bisa diunduh user.
 */
export function expiresAtOnUpload(
  source: DocumentSource,
  invoiceStatus: InvoiceStatus | undefined,
  now = new Date(),
): Date | null {
  if (
    source === DocumentSource.Deliverable &&
    invoiceStatus !== InvoiceStatus.Paid
  )
    return null;
  return keepUntil(now);
}

/** Mulai hitung mundur file hasil yang tadinya terkunci: setelah Pembayaran Akhir, atau pesanan dibatalkan. */
export function startDeliverableCountdown(
  documents: Repository<Document>,
  orderId: string,
  from = new Date(),
) {
  return documents.update(
    {
      orderId,
      source: DocumentSource.Deliverable,
      expiresAt: IsNull(),
      fileDeletedAt: IsNull(),
    },
    { expiresAt: keepUntil(from) },
  );
}
