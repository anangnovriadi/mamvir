import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateOrderDto {
  @Type(() => Number)
  @IsInt({ message: 'Pilih layanan yang ingin dipesan' })
  @Min(1, { message: 'Pilih layanan yang ingin dipesan' })
  serviceId: number;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsString()
  @MaxLength(2000, { message: 'Catatan maksimal 2000 karakter' })
  notes?: string | null;
}
