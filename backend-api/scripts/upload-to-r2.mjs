// Sekali jalan: salin file dokumen lama dari UPLOAD_DIR ke bucket R2. Aman diulang;
// file yang sudah ada di bucket dilewati. File lokal tidak dihapus.
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { S3Disk } from '@nestjs/storage';

try {
  process.loadEnvFile('.env');
} catch {
  // .env tidak ada: pakai variabel lingkungan yang sudah diset
}
const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } =
  process.env;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
  console.error('Isi R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY dan R2_BUCKET di .env.');
  process.exit(1);
}

const disk = new S3Disk({
  bucket: R2_BUCKET,
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  region: 'auto',
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});
const dir = resolve(process.env.UPLOAD_DIR ?? 'uploads');

let names = [];
try {
  names = (await readdir(dir, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name);
} catch {
  console.log(`Folder ${dir} tidak ada, tidak ada yang disalin.`);
  process.exit(0);
}

let copied = 0;
for (const name of names) {
  if (await disk.exists(name)) continue;
  await disk.put(name, await readFile(join(dir, name)));
  copied++;
  console.log(`Disalin: ${name}`);
}
console.log(`Selesai: ${copied} disalin, ${names.length - copied} sudah ada di ${R2_BUCKET}.`);
