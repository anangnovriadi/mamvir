import type {
  FinanceCategory,
  FinanceEntryType,
} from '../finance-entry.enums.js';
import type { FinanceEntry } from '../finance-entry.entity.js';

export class FinanceEntryResponseDto {
  id: string;
  type: FinanceEntryType;
  category: FinanceCategory;
  description: string;
  amount: number;
  occurredOn: string;
  notes: string | null;
  createdAt: string;

  static from(entry: FinanceEntry): FinanceEntryResponseDto {
    return {
      id: entry.id,
      type: entry.type,
      category: entry.category,
      description: entry.description,
      amount: entry.amount,
      occurredOn: entry.occurredOn,
      notes: entry.notes,
      createdAt: entry.createdAt.toISOString(),
    };
  }
}

/** Satu baris di daftar transaksi: dari pesanan (otomatis) atau catatan manual. */
export type FinanceTransaction = {
  id: string;
  source: 'order' | 'manual';
  type: FinanceEntryType;
  category: FinanceCategory | 'order';
  description: string;
  amount: number;
  /** Potongan payment gateway untuk baris dari pesanan, 0 untuk catatan manual. */
  gatewayFee: number;
  date: string;
  notes: string | null;
  order: {
    id: string;
    code: string;
    customerName: string;
  } | null;
  createdAt: string;
};
