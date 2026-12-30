import { IsNull } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { DocumentSource } from './document-source.enum.js';
import {
  expiresAtOnUpload,
  KEEP_DAYS,
  startDeliverableCountdown,
} from './file-retention.js';

const at = (iso: string) => new Date(iso);

describe('masa simpan file', () => {
  const now = at('2027-01-01T00:00:00Z');
  const in30Days = at('2027-01-31T00:00:00Z');

  it('dihitung 30 hari sejak diunggah', () => {
    expect(KEEP_DAYS).toBe(30);
    for (const source of [
      DocumentSource.OrderAttachment,
      DocumentSource.Discussion,
      DocumentSource.PaymentProof,
    ]) {
      expect(expiresAtOnUpload(source, InvoiceStatus.Partial, now)).toEqual(
        in30Days,
      );
    }
  });

  it('file hasil yang masih terkunci belum dihitung; yang sudah terbuka langsung dihitung', () => {
    expect(
      expiresAtOnUpload(DocumentSource.Deliverable, InvoiceStatus.Partial, now),
    ).toBeNull();
    expect(
      expiresAtOnUpload(DocumentSource.Deliverable, InvoiceStatus.Paid, now),
    ).toEqual(in30Days);
  });

  it('Pembayaran Akhir memulai hitung mundur file hasil yang belum dihitung', async () => {
    const documents = { update: vi.fn() };
    await startDeliverableCountdown(documents as never, 'o-1', now);
    expect(documents.update).toHaveBeenCalledWith(
      {
        orderId: 'o-1',
        source: DocumentSource.Deliverable,
        expiresAt: IsNull(),
        fileDeletedAt: IsNull(),
      },
      { expiresAt: in30Days },
    );
  });
});
