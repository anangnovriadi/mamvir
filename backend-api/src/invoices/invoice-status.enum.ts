export enum InvoiceStatus {
  Unpaid = 'unpaid',
  Paid = 'paid',
  /** Pesanannya dibatalkan, tagihan tidak perlu dibayar. */
  Void = 'void',
}
