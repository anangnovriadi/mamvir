import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { ScheduleMode, ScheduleStatus } from '../schedule.enums.js';

// kolom opsional: teks kosong disimpan sebagai null
const trimToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const sent = (_: unknown, value: unknown) => value !== undefined;

export class CreateScheduleDto {
  @IsUUID('all', { message: 'Pilih pesanan' })
  orderId: string;

  @Transform(trim)
  @IsString({ message: 'Judul sesi wajib diisi' })
  @IsNotEmpty({ message: 'Judul sesi wajib diisi' })
  @MaxLength(150, { message: 'Judul maksimal 150 karakter' })
  title: string;

  /** ISO 8601 dengan zona waktu, mis. 2027-01-05T12:00:00.000Z. */
  @IsDateString({}, { message: 'Waktu mulai tidak valid' })
  startsAt: string;

  @Type(() => Number)
  @IsInt({ message: 'Durasi tidak valid' })
  @Min(15, { message: 'Durasi minimal 15 menit' })
  @Max(480, { message: 'Durasi maksimal 8 jam' })
  durationMinutes: number;

  @IsEnum(ScheduleMode, { message: 'Pilih online atau tatap muka' })
  mode: ScheduleMode;

  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500, { message: 'Link atau lokasi maksimal 500 karakter' })
  location?: string | null;

  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(2000, { message: 'Catatan maksimal 2000 karakter' })
  notes?: string | null;
}

export class UpdateScheduleDto {
  @ValidateIf(sent)
  @Transform(trim)
  @IsString({ message: 'Judul sesi wajib diisi' })
  @IsNotEmpty({ message: 'Judul sesi wajib diisi' })
  @MaxLength(150)
  title?: string;

  @ValidateIf(sent)
  @IsDateString({}, { message: 'Waktu mulai tidak valid' })
  startsAt?: string;

  @ValidateIf(sent)
  @Type(() => Number)
  @IsInt()
  @Min(15, { message: 'Durasi minimal 15 menit' })
  @Max(480, { message: 'Durasi maksimal 8 jam' })
  durationMinutes?: number;

  @ValidateIf(sent)
  @IsEnum(ScheduleMode, { message: 'Pilih online atau tatap muka' })
  mode?: ScheduleMode;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  location?: string | null;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Transform(trimToNull)
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ValidateIf(sent)
  @IsEnum(ScheduleStatus, { message: 'Status tidak valid' })
  status?: ScheduleStatus;
}

/** User memilih sendiri waktu sesi untuk pesanan Tutoring yang sudah lunas. */
export class BookSessionDto {
  @IsUUID('all', { message: 'Pilih pesanan' })
  orderId: string;

  /** ISO 8601, minimal 24 jam dari sekarang. */
  @IsDateString({}, { message: 'Waktu sesi tidak valid' })
  startsAt: string;

  /** Topik yang ingin dibahas, agar mentor bisa bersiap. */
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(2000, { message: 'Catatan maksimal 2000 karakter' })
  notes?: string | null;
}
