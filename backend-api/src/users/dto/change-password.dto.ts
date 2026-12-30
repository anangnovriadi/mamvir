import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ChangePasswordDto {
  /** Tidak dipakai untuk akun Google yang belum punya password (membuat password pertama). */
  @IsOptional()
  @IsString({ message: 'Masukkan password saat ini' })
  @IsNotEmpty({ message: 'Masukkan password saat ini' })
  @MaxLength(128)
  currentPassword?: string;

  /** Aturan kekuatan dicek di ProfileService (sama dengan saat daftar). */
  @IsString({ message: 'Masukkan password baru' })
  @IsNotEmpty({ message: 'Masukkan password baru' })
  @MaxLength(128, { message: 'Password maksimal 128 karakter' })
  newPassword: string;
}
