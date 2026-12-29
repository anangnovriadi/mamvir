import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { OrderStatus } from '../orders/order-status.enum.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Masa simpan file setelah pesanan selesai, atau setelah hasil dikirim bila Pembayaran Akhir belum masuk. */
export const KEEP_DAYS_AFTER_DONE = 180;
/** Masa simpan file setelah pesanan dibatalkan. */
export const KEEP_DAYS_AFTER_CANCEL = 30;
/** User diingatkan sekian hari sebelum file dihapus. */
export const REMIND_DAYS_BEFORE = 7;

type RetentionOrder = {
  status: OrderStatus;
  closedAt: Date | null;
  deliveredAt: Date | null;
  filesRemindedAt?: Date | null;
  invoice?: { status: InvoiceStatus } | null;
};

const addDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * DAY_MS);

/**
 * Kapan file pesanan dihapus otomatis; null selama pesanan masih berjalan.
 * Data pesanan, tagihan, dan riwayat diskusi tetap disimpan, hanya isi file yang dihapus.
 * File tidak pernah dihapus kurang dari REMIND_DAYS_BEFORE hari setelah user diingatkan.
 */
export function filesExpireAt(order: RetentionOrder): Date | null {
  const expireAt = baseExpiry(order);
  if (!expireAt || !order.filesRemindedAt) return expireAt;
  const earliest = addDays(order.filesRemindedAt, REMIND_DAYS_BEFORE);
  return expireAt < earliest ? earliest : expireAt;
}

function baseExpiry(order: RetentionOrder): Date | null {
  if (order.status === OrderStatus.Completed && order.closedAt)
    return addDays(order.closedAt, KEEP_DAYS_AFTER_DONE);
  if (order.status === OrderStatus.Cancelled && order.closedAt)
    return addDays(order.closedAt, KEEP_DAYS_AFTER_CANCEL);
  // hasil sudah dikirim tetapi Pembayaran Akhir tidak kunjung masuk
  if (order.invoice?.status === InvoiceStatus.Partial && order.deliveredAt)
    return addDays(order.deliveredAt, KEEP_DAYS_AFTER_DONE);
  return null;
}
