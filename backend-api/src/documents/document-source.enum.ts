/** Dari mana sebuah file berasal. */
export enum DocumentSource {
  /** Dilampirkan user saat memesan layanan. */
  OrderAttachment = 'order_attachment',
  /** Dikirim lewat diskusi pesanan (oleh user atau mentor). */
  Discussion = 'discussion',
}
