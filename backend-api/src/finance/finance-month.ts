/** WIB (UTC+7) tanpa daylight saving, jadi cukup geser 7 jam. */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export type MonthRange = {
  /** Tanggal pertama bulan, YYYY-MM-DD. */
  startDate: string;
  /** Tanggal pertama bulan berikutnya (eksklusif), YYYY-MM-DD. */
  endDate: string;
  /** Batas waktu dalam UTC untuk kolom datetime seperti paid_at. */
  startAt: Date;
  endAt: Date;
};

export function monthRange(month: string): MonthRange {
  const [year, monthNumber] = month.split('-').map(Number);
  const start = Date.UTC(year, monthNumber - 1, 1);
  const end = Date.UTC(year, monthNumber, 1);
  return {
    startDate: new Date(start).toISOString().slice(0, 10),
    endDate: new Date(end).toISOString().slice(0, 10),
    startAt: new Date(start - WIB_OFFSET_MS),
    endAt: new Date(end - WIB_OFFSET_MS),
  };
}

/** Geser bulan: shiftMonth('2026-01', -1) menjadi '2025-12'. */
export function shiftMonth(month: string, delta: number) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + delta, 1))
    .toISOString()
    .slice(0, 7);
}

/** Tanggal WIB dari waktu UTC, YYYY-MM-DD. */
export function wibDate(date: Date) {
  return new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}
