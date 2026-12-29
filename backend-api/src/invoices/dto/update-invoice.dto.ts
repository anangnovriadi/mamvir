import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** Admin menyesuaikan nominal sebelum dibayar. Status lunas hanya dari Midtrans. */
export class UpdateInvoiceDto {
  @Type(() => Number)
  @IsInt({ message: 'Nominal harus berupa angka' })
  @Min(0, { message: 'Nominal tidak boleh negatif' })
  @Max(100_000_000, { message: 'Nominal terlalu besar' })
  amount: number;
}
