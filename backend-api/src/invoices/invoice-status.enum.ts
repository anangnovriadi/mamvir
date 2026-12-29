export enum InvoiceStatus {
  Unpaid = 'unpaid',
  /** Pembayaran Awal (50%) diterima, Pembayaran Akhir belum. */
  Partial = 'partial',
  Paid = 'paid',
  /** Pesanannya dibatalkan, tagihan tidak perlu dibayar. */
  Void = 'void',
}
