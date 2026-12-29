import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class AvailabilityDayDto {
  /** 1 Senin sampai 7 Minggu. */
  @IsInt()
  @Min(1)
  @Max(7)
  weekday: number;

  /** Jam mulai WIB tepat di awal jam, 06:00 sampai 22:00. */
  @IsArray()
  @ArrayMaxSize(24)
  @Matches(/^(0[6-9]|1\d|2[0-2]):00$/, {
    each: true,
    message: 'Jam tersedia harus di awal jam, antara 06.00 dan 22.00',
  })
  times: string[];
}

export class ClosureDto {
  /** Tanggal WIB, yyyy-MM-dd. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Tanggal libur tidak valid' })
  date: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsString()
  @MaxLength(100, { message: 'Keterangan libur maksimal 100 karakter' })
  note?: string | null;
}

/** Ketersediaan satu minggu penuh dan tanggal libur, disimpan sekaligus. */
export class SaveAvailabilityDto {
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => AvailabilityDayDto)
  days: AvailabilityDayDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ClosureDto)
  closures?: ClosureDto[];
}
