import { registerAs } from '@nestjs/config';

export const mailConfig = registerAs('mail', () => ({
  /**
   * Server SMTP pengirim, mis. smtps://admin%40mamvir.id:password@smtp.hostinger.com:465.
   * Kosong: email disimpan sebagai file .eml di var/mail (development), tidak terkirim.
   */
  smtpUrl: process.env.SMTP_URL ?? '',
  from: process.env.MAIL_FROM ?? 'Mamvir <admin@mamvir.id>',
  /** Alamat admin-ui, untuk tautan di email (mis. atur ulang password). */
  appUrl: (process.env.ADMIN_URL ?? 'http://localhost:5173').replace(
    /\/+$/,
    '',
  ),
}));
