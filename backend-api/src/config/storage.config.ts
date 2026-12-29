import { resolve } from 'node:path';
import { registerAs, type ConfigType } from '@nestjs/config';
import { LocalDisk, S3Disk, type StorageModuleOptions } from '@nestjs/storage';

export const storageConfig = registerAs('storage', () => ({
  /** Folder file dokumen bila R2 belum diisi (development). */
  uploadDir: resolve(process.env.UPLOAD_DIR ?? 'uploads'),
  /**
   * Cloudflare R2 (S3 API). Semua terisi: file disimpan di bucket privat;
   * salah satu kosong: file disimpan di uploadDir.
   */
  r2: {
    accountId: process.env.R2_ACCOUNT_ID ?? '',
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
    bucket: process.env.R2_BUCKET ?? '',
  },
}));

/** Satu disk privat untuk semua dokumen: bucket R2 bila diisi, folder lokal bila tidak. */
export function createStorageOptions(
  config: ConfigType<typeof storageConfig>,
): StorageModuleOptions {
  const { accountId, accessKeyId, secretAccessKey, bucket } = config.r2;
  const documents =
    accountId && accessKeyId && secretAccessKey && bucket
      ? new S3Disk({
          bucket,
          endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
          region: 'auto',
          credentials: { accessKeyId, secretAccessKey },
        })
      : new LocalDisk({ root: config.uploadDir });
  return { default: 'documents', disks: { documents } };
}
