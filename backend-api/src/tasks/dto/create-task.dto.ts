import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateTaskDto {
  @IsUUID('all', { message: 'Pilih pesanan' })
  orderId: string;

  @Transform(trim)
  @IsString({ message: 'Judul tugas wajib diisi' })
  @IsNotEmpty({ message: 'Judul tugas wajib diisi' })
  @MaxLength(200, { message: 'Judul maksimal 200 karakter' })
  title: string;

  /** Format YYYY-MM-DD. */
  @IsOptional()
  @IsDateString({ strict: true }, { message: 'Tanggal tenggat tidak valid' })
  dueDate?: string | null;
}
