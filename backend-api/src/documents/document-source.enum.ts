/** Dari mana sebuah file berasal. */
export enum DocumentSource {
  /** Dilampirkan user saat memesan layanan. */
  OrderAttachment = 'order_attachment',
  /** Dikirim lewat diskusi pesanan (oleh user atau mentor). */
  Discussion = 'discussion',
  /** File hasil pengerjaan dari admin; terbuka setelah Pembayaran Akhir. */
  Deliverable = 'deliverable',
  /** Bukti transfer yang diunggah user untuk konfirmasi pembayaran. */
  PaymentProof = 'payment_proof',
}
