import { registerAs } from '@nestjs/config';

export const googleConfig = registerAs('google', () => ({
  /**
   * OAuth client dari Google Cloud Console (tipe Desktop app) dan refresh token akun Google
   * mentor dari `npm run google:token`. Salah satu kosong berarti link Meet diisi manual.
   */
  clientId: process.env.GOOGLE_CLIENT_ID ?? '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  refreshToken: process.env.GOOGLE_REFRESH_TOKEN ?? '',
}));
