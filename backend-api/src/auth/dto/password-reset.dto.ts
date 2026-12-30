import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(255)
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Tautan tidak valid' })
  @MaxLength(200)
  token: string;

  /** Aturan kekuatan dicek di PasswordResetService (sama dengan saat daftar). */
  @IsString({ message: 'Masukkan password baru' })
  @IsNotEmpty({ message: 'Masukkan password baru' })
  @MaxLength(128, { message: 'Password maksimal 128 karakter' })
  password: string;
}

export class ResetTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  token: string;
}
