import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export class FinanceMonthQueryDto {
  /** Bulan laporan (WIB), format YYYY-MM. */
  @Matches(MONTH, { message: 'Bulan tidak valid' })
  month: string;
}

export const TRANSACTION_FILTERS = ['income', 'expense', 'order'] as const;
export type TransactionFilter = (typeof TRANSACTION_FILTERS)[number];

export const TRANSACTION_SORT_FIELDS = [
  'description',
  'category',
  'date',
  'amount',
] as const;
export type TransactionSortField = (typeof TRANSACTION_SORT_FIELDS)[number];

export class ListTransactionsQueryDto extends FinanceMonthQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  /** income: semua pemasukan (pesanan dan manual), expense: pengeluaran, order: hanya dari pesanan. */
  @IsOptional()
  @IsIn(TRANSACTION_FILTERS)
  type?: TransactionFilter;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  /** Tanpa sortBy, transaksi terbaru di atas. */
  @IsOptional()
  @IsIn(TRANSACTION_SORT_FIELDS)
  sortBy?: TransactionSortField;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}
