import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

/** Variabel environment yang wajib ada; aplikasi berhenti saat startup jika tidak valid. */
class EnvironmentVariables {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT?: number;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  /** Minimal 32 byte untuk HS256. Buat dengan: openssl rand -base64 48 */
  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  @IsOptional()
  @IsString()
  JWT_TTL?: string;

  /** Folder penyimpanan file dokumen (bawaan: ./uploads). */
  @IsOptional()
  @IsString()
  UPLOAD_DIR?: string;

  /** Cloudflare R2 untuk file dokumen; kosongkan untuk menyimpan di UPLOAD_DIR. */
  @IsOptional()
  @IsString()
  R2_ACCOUNT_ID?: string;

  @IsOptional()
  @IsString()
  R2_ACCESS_KEY_ID?: string;

  @IsOptional()
  @IsString()
  R2_SECRET_ACCESS_KEY?: string;

  @IsOptional()
  @IsString()
  R2_BUCKET?: string;

  /** Google Meet otomatis; kosongkan untuk mengisi link Meet manual. */
  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_SECRET?: string;

  /** Dari `npm run google:token`. */
  @IsOptional()
  @IsString()
  GOOGLE_REFRESH_TOKEN?: string;

  /** Login dan daftar dengan Google (OAuth client tipe Web application). */
  @IsOptional()
  @IsString()
  GOOGLE_LOGIN_CLIENT_ID?: string;

  /** Email tambahan yang ikut diundang ke setiap sesi, dipisah koma. */
  @IsOptional()
  @IsString()
  GOOGLE_INVITE_EMAILS?: string;

  /** SMTP pengirim email (mis. Hostinger); kosong: email disimpan di var/mail. */
  @IsOptional()
  @IsString()
  SMTP_URL?: string;

  @IsOptional()
  @IsString()
  MAIL_FROM?: string;

  /** Notifikasi admin ke Telegram; kosongkan untuk mematikan. */
  @IsOptional()
  @IsString()
  TELEGRAM_BOT_TOKEN?: string;

  @IsOptional()
  @IsString()
  TELEGRAM_CHAT_ID?: string;

  /** Pembayaran online Midtrans; kosongkan untuk mematikan. */
  @IsOptional()
  @IsString()
  MIDTRANS_SERVER_KEY?: string;

  @IsOptional()
  @IsString()
  MIDTRANS_SIGNATURE_KEY?: string;

  /** false untuk produksi; selain itu sandbox. */
  @IsOptional()
  @IsString()
  MIDTRANS_SANDBOX?: string;

  @IsOptional()
  @IsString()
  MIDTRANS_NOTIFICATION_URL?: string;

  /** Alamat admin-ui, tujuan kembali setelah membayar. */
  @IsOptional()
  @IsString()
  ADMIN_URL?: string;

  /** Origin yang boleh memanggil API, dipisah koma. */
  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const env = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(env, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Environment tidak valid:\n${errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('\n')}`,
    );
  }
  return env;
}
