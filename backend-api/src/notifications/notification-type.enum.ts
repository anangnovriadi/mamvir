export enum NotificationType {
  OrderCreated = 'order_created',
  Message = 'message',
  OrderStatus = 'order_status',
  InvoicePaid = 'invoice_paid',
  Schedule = 'schedule',
  PaymentConfirmation = 'payment_confirmation',
  Review = 'review',
  /** Admin mengirim file hasil pengerjaan. */
  Deliverable = 'deliverable',
  /** File pesanan akan dihapus otomatis karena masa simpan hampir berakhir. */
  FilesExpiring = 'files_expiring',
}
