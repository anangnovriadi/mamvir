import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  ALL_FINANCE_CATEGORIES,
  type FinanceCategory,
  FinanceEntryType,
} from '../finance-entry.enums.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const sent = (_: unknown, value: unknown) => value !== undefined;
const MAX_AMOUNT = 1_000_000_000;

export class CreateFinanceEntryDto {
  /** Hanya pengeluaran: pemasukan tercatat otomatis dari tagihan pesanan yang lunas. */
  @IsOptional()
  @IsIn([FinanceEntryType.Expense], {
    message: 'Pemasukan tercatat otomatis dari pesanan',
  })
  type: FinanceEntryType = FinanceEntryType.Expense;

  @IsIn(ALL_FINANCE_CATEGORIES, { message: 'Pilih kategori' })
  category: FinanceCategory;

  @Transform(trim)
  @IsString({ message: 'Keterangan wajib diisi' })
  @IsNotEmpty({ message: 'Keterangan wajib diisi' })
  @MaxLength(150, { message: 'Keterangan maksimal 150 karakter' })
  description: string;

  @Type(() => Number)
  @IsInt({ message: 'Nominal harus angka bulat' })
  @Min(1, { message: 'Nominal minimal Rp 1' })
  @Max(MAX_AMOUNT, { message: 'Nominal terlalu besar' })
  amount: number;

  /** Format YYYY-MM-DD. */
  @IsDateString({ strict: true }, { message: 'Tanggal tidak valid' })
  occurredOn: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Catatan maksimal 500 karakter' })
  notes?: string | null;
}

export class UpdateFinanceEntryDto {
  @ValidateIf(sent)
  @IsIn(ALL_FINANCE_CATEGORIES, { message: 'Pilih kategori' })
  category?: FinanceCategory;

  @ValidateIf(sent)
  @Transform(trim)
  @IsString({ message: 'Keterangan wajib diisi' })
  @IsNotEmpty({ message: 'Keterangan wajib diisi' })
  @MaxLength(150, { message: 'Keterangan maksimal 150 karakter' })
  description?: string;

  @ValidateIf(sent)
  @Type(() => Number)
  @IsInt({ message: 'Nominal harus angka bulat' })
  @Min(1, { message: 'Nominal minimal Rp 1' })
  @Max(MAX_AMOUNT, { message: 'Nominal terlalu besar' })
  amount?: number;

  @ValidateIf(sent)
  @IsDateString({ strict: true }, { message: 'Tanggal tidak valid' })
  occurredOn?: string;

  /** null menghapus catatan. */
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Catatan maksimal 500 karakter' })
  notes?: string | null;
}
