import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateMessageDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Pesan wajib diisi' })
  @IsNotEmpty({ message: 'Pesan wajib diisi' })
  @MaxLength(5000, { message: 'Pesan maksimal 5000 karakter' })
  body: string;
}
