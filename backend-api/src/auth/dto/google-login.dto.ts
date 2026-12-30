import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** ID token (credential) dari tombol Google Identity Services. */
export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Token Google wajib diisi' })
  @MaxLength(4096)
  credential: string;
}
