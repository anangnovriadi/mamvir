import { resolve } from 'node:path';
import { registerAs } from '@nestjs/config';

export const storageConfig = registerAs('storage', () => ({
  /** Folder file dokumen; di server arahkan ke disk yang di-backup. */
  uploadDir: resolve(process.env.UPLOAD_DIR ?? 'uploads'),
}));
