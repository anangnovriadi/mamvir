export enum OrderStatus {
  /** Baru dipesan, menunggu dikonfirmasi admin. */
  Pending = 'pending',
  /** Sedang dikerjakan bersama mentor. */
  InProgress = 'in_progress',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

/** Waktu ditutup untuk status baru: diisi saat selesai atau batal, dikosongkan bila dibuka lagi. */
export function closedAtFor(status: OrderStatus): Date | null {
  return status === OrderStatus.Completed || status === OrderStatus.Cancelled
    ? new Date()
    : null;
}
