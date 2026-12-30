import { registerAs } from '@nestjs/config';

/** Email admin Mamvir yang selalu menerima undangan sesi. */
const DEFAULT_INVITE_EMAILS = 'admin@mamvir.id';

export const googleConfig = registerAs('google', () => ({
  /**
   * OAuth client dari Google Cloud Console (tipe Desktop app) dan refresh token akun Google
   * mentor dari `npm run google:token`. Salah satu kosong berarti link Meet diisi manual.
   */
  clientId: process.env.GOOGLE_CLIENT_ID ?? '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  refreshToken: process.env.GOOGLE_REFRESH_TOKEN ?? '',
  /** OAuth client tipe Web application untuk tombol "Lanjutkan dengan Google"; kosong berarti mati. */
  loginClientId: process.env.GOOGLE_LOGIN_CLIENT_ID ?? '',
  /**
   * Email yang selalu ikut diundang ke setiap sesi (bawaan admin@mamvir.id).
   * GOOGLE_INVITE_EMAILS menimpa daftar ini (pisahkan dengan koma); isi kosong untuk mematikan.
   */
  inviteEmails: (process.env.GOOGLE_INVITE_EMAILS ?? DEFAULT_INVITE_EMAILS)
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
}));
