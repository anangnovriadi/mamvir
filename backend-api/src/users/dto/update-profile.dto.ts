import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

/** 0812..., +62812..., atau 62812... dengan spasi atau tanda hubung menjadi 62812...; kosong menjadi null. */
const normalizePhone = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const digits = value.replace(/[\s.()-]/g, '').replace(/^\+/, '');
  if (!digits) return null;
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
};

/** Nama dan nomor WhatsApp yang bisa diubah; email tetap (field lain ditolak ValidationPipe). */
export class UpdateProfileDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Nama wajib diisi' })
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  @MaxLength(100, { message: 'Nama maksimal 100 karakter' })
  name: string;

  /** Opsional; kirim kosong untuk menghapus. */
  @IsOptional()
  @Transform(normalizePhone)
  @Matches(/^628\d{7,11}$/, {
    message: 'Nomor WhatsApp tidak valid. Contoh: 081234567890',
  })
  phone?: string | null;
}
