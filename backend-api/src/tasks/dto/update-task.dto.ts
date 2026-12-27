import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { TaskStatus } from '../task-status.enum.js';

const sent = (_: unknown, value: unknown) => value !== undefined;

export class UpdateTaskDto {
  @ValidateIf(sent)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Judul tugas wajib diisi' })
  @IsNotEmpty({ message: 'Judul tugas wajib diisi' })
  @MaxLength(200, { message: 'Judul maksimal 200 karakter' })
  title?: string;

  @ValidateIf(sent)
  @IsEnum(TaskStatus, { message: 'Status tidak valid' })
  status?: TaskStatus;

  /** null menghapus tenggat. */
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsDateString({ strict: true }, { message: 'Tanggal tenggat tidak valid' })
  dueDate?: string | null;
}
