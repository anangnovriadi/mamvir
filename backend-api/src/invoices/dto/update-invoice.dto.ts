import { Type } from 'class-transformer';
import { IsIn, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { InvoiceStatus } from '../invoice-status.enum.js';

const sent = (_: unknown, value: unknown) => value !== undefined;

/** Admin menandai lunas atau belum bayar, dan menyesuaikan nominal. */
export class UpdateInvoiceDto {
  @ValidateIf(sent)
  @IsIn([InvoiceStatus.Unpaid, InvoiceStatus.Paid], {
    message: 'Status tidak valid',
  })
  status?: InvoiceStatus.Unpaid | InvoiceStatus.Paid;

  @ValidateIf(sent)
  @Type(() => Number)
  @IsInt({ message: 'Nominal harus berupa angka' })
  @Min(0, { message: 'Nominal tidak boleh negatif' })
  @Max(100_000_000, { message: 'Nominal terlalu besar' })
  amount?: number;
}
