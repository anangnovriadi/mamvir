export enum OrderStatus {
  /** Baru dipesan, menunggu dikonfirmasi admin. */
  Pending = 'pending',
  /** Sedang dikerjakan bersama mentor. */
  InProgress = 'in_progress',
  Completed = 'completed',
  Cancelled = 'cancelled',
}
