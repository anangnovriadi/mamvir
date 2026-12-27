import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const SCHEDULE_RANGES = ['upcoming', 'past', 'all'] as const;
export type ScheduleRange = (typeof SCHEDULE_RANGES)[number];

export class ListSchedulesQueryDto {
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

  /** upcoming: belum lewat dan tidak dibatalkan (terdekat dulu); past: sudah lewat, selesai, atau batal. */
  @IsOptional()
  @IsIn(SCHEDULE_RANGES)
  range: ScheduleRange = 'upcoming';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;
}

export class CalendarQueryDto {
  @IsDateString({}, { message: 'Tanggal awal tidak valid' })
  from: string;

  @IsDateString({}, { message: 'Tanggal akhir tidak valid' })
  to: string;
}
