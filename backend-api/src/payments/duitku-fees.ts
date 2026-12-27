/**
 * Biaya transaksi Duitku (https://www.duitku.com/harga/, dicek 27 Des 2026).
 * Semua sudah termasuk PPN dan dipotong dari dana yang diterima merchant.
 *
 * Dipakai untuk estimasi. Saat integrasi, simpan biaya sebenarnya dari Duitku
 * ke invoices.gateway_fee, karena tarif bisa berubah dan Indomaret memakai MDR.
 */
export const DUITKU_FEES = {
  credit_card: { label: 'Kartu Kredit', percent: 2.9, flat: 2500 },
  va_bca: { label: 'Virtual Account BCA', flat: 5000 },
  va_mandiri: { label: 'Virtual Account Mandiri', flat: 4000 },
  va_artha_graha: { label: 'Virtual Account Artha Graha', flat: 1500 },
  va_sahabat_sampoerna: {
    label: 'Virtual Account Sahabat Sampoerna',
    flat: 1500,
  },
  va_other: { label: 'Virtual Account bank lain', flat: 3000 },
  alfamart: { label: 'Alfamart', flat: 2500 },
  pegadaian: { label: 'Pegadaian', flat: 2500 },
  pos_indonesia: { label: 'POS Indonesia', flat: 2500 },
  // MDR ditentukan Indomaret, jadi estimasi ini belum termasuk MDR
  indomaret: { label: 'Indomaret', flat: 1000 },
  ovo: { label: 'OVO', percent: 1.67 },
  dana: { label: 'DANA', percent: 1.67 },
  linkaja: { label: 'LinkAja', percent: 1.67 },
  linkaja_fixed: { label: 'LinkAja (tarif tetap)', flat: 3330 },
  shopeepay: { label: 'ShopeePay', percent: 2 },
  qris: { label: 'QRIS', percent: 0.7 },
  indodana: { label: 'Indodana', percent: 2.3 },
  atome: { label: 'Atome', percent: 5.5 },
  jenius_pay: { label: 'Jenius Pay', percent: 2 },
} as const satisfies Record<
  string,
  { label: string; percent?: number; flat?: number }
>;

export type PaymentMethod = keyof typeof DUITKU_FEES;

export const PAYMENT_METHODS = Object.keys(DUITKU_FEES) as PaymentMethod[];

/** Estimasi biaya dalam rupiah (dibulatkan ke atas) untuk nominal tertentu. */
export function estimateDuitkuFee(method: PaymentMethod, amount: number) {
  const fee: { percent?: number; flat?: number } = DUITKU_FEES[method];
  return Math.ceil((amount * (fee.percent ?? 0)) / 100) + (fee.flat ?? 0);
}
