export enum FinanceEntryType {
  Income = 'income',
  Expense = 'expense',
}

/** Kategori catatan manual (pengeluaran). Omset dari pesanan dihitung dari tagihan lunas. */
export const FINANCE_CATEGORIES = {
  [FinanceEntryType.Expense]: [
    'server',
    'domain',
    'software',
    'marketing',
    'mentor_fee',
    'operational',
    // Duitku: BI-Fast Rp 2.500 per penarikan ke rekening bank
    'withdrawal_fee',
    // Duitku belum menyediakan refund, jadi pengembalian dana dicatat manual
    'refund',
    'other_expense',
  ],
  // pemasukan hanya dari pesanan (otomatis), tidak dicatat manual
  [FinanceEntryType.Income]: [],
} as const satisfies Record<FinanceEntryType, readonly string[]>;

export type FinanceCategory =
  (typeof FINANCE_CATEGORIES)[FinanceEntryType][number];

export const ALL_FINANCE_CATEGORIES: readonly FinanceCategory[] = [
  ...FINANCE_CATEGORIES[FinanceEntryType.Expense],
  ...FINANCE_CATEGORIES[FinanceEntryType.Income],
];
