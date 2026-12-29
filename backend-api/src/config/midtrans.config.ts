import { registerAs } from '@nestjs/config';

export const midtransConfig = registerAs('midtrans', () => ({
  /**
   * Server Key dan Signature Secret Key dari Settings > Access Keys di dashboard Midtrans.
   * Salah satu kosong berarti pembayaran online mati.
   */
  serverKey: process.env.MIDTRANS_SERVER_KEY ?? '',
  signatureKey: process.env.MIDTRANS_SIGNATURE_KEY ?? '',
  /** true (bawaan): pakai sandbox Midtrans. Isi false untuk produksi. */
  sandbox: process.env.MIDTRANS_SANDBOX !== 'false',
  /**
   * Alamat publik penerima notifikasi pembayaran. Bila diisi, menggantikan Notification URL
   * di dashboard untuk setiap transaksi; bila kosong, dashboard yang dipakai.
   */
  notificationUrl: process.env.MIDTRANS_NOTIFICATION_URL ?? '',
  /** Tujuan kembali mahasiswa setelah membayar. */
  adminUrl: (process.env.ADMIN_URL ?? 'http://localhost:5173').replace(
    /\/+$/,
    '',
  ),
}));
