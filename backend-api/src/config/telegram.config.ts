import { registerAs } from '@nestjs/config';

export const telegramConfig = registerAs('telegram', () => ({
  /**
   * Token bot dari @BotFather dan ID chat (grup admin) tujuan notifikasi.
   * Salah satu kosong berarti notifikasi Telegram mati.
   */
  botToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
  chatId: process.env.TELEGRAM_CHAT_ID ?? '',
  /** Alamat admin-ui, untuk tombol "Buka di Dashboard". */
  adminUrl: (process.env.ADMIN_URL ?? 'http://localhost:5173').replace(
    /\/+$/,
    '',
  ),
}));
