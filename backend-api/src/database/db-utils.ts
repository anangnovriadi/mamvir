import { randomInt } from 'node:crypto';
import { QueryFailedError } from 'typeorm';

// tanpa huruf atau angka yang mirip (0 O 1 I L)
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Kode pendek acak untuk ditampilkan, mis. randomCode('MV') = MV-7K2Q9D. */
export function randomCode(prefix: string, length = 6) {
  let code = `${prefix}-`;
  for (let i = 0; i < length; i++)
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/** Pelanggaran constraint unik di MariaDB. */
export function isDuplicateEntry(error: unknown) {
  return (
    error instanceof QueryFailedError &&
    (error as QueryFailedError & { driverError?: { code?: string } })
      .driverError?.code === 'ER_DUP_ENTRY'
  );
}
