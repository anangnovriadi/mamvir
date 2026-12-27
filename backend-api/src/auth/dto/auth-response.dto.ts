import type { UserResponseDto } from '../../users/dto/user-response.dto.js';

export class AuthResponseDto {
  accessToken: string;
  tokenType: 'Bearer';
  /** Detik sampai token kedaluwarsa. */
  expiresIn: number;
  /** Waktu kedaluwarsa (ISO, UTC), agar klien bisa logout otomatis tepat waktu. */
  expiresAt: string;
  user: UserResponseDto;
}
