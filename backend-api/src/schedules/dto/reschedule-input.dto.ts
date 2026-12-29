import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateRescheduleDto {
  /** Waktu mulai baru (ISO). */
  @IsDateString({}, { message: 'Waktu baru tidak valid' })
  proposedStartsAt: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500, { message: 'Alasan maksimal 500 karakter' })
  reason?: string;
}

export class ReviewRescheduleDto {
  @IsIn(['approve', 'reject'], { message: 'Aksi tidak valid' })
  action: 'approve' | 'reject';

  /** Wajib saat menolak, agar user tahu alasannya. */
  @ValidateIf((dto: ReviewRescheduleDto) => dto.action === 'reject')
  @Transform(trim)
  @IsString({ message: 'Alasan penolakan wajib diisi' })
  @MaxLength(500, { message: 'Alasan maksimal 500 karakter' })
  note?: string;
}
