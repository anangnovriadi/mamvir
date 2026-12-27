import type { DataSourceOptions } from 'typeorm';

/**
 * Opsi TypeORM yang sama untuk aplikasi Nest dan CLI migrasi (data-source.ts).
 *
 * synchronize selalu false: skema hanya berubah lewat migrasi, sehingga
 * menambah tabel baru tidak pernah menyentuh baris data yang sudah ada.
 */
export function typeOrmOptions(url: string): DataSourceOptions {
  return {
    type: 'mariadb',
    url,
    charset: 'utf8mb4_unicode_ci',
    // simpan dan baca waktu dalam UTC
    timezone: 'Z',
    synchronize: false,
    migrationsRun: false,
    migrations: [`${import.meta.dirname}/migrations/*.js`],
    migrationsTableName: 'migrations',
    // MariaDB meng-commit DDL langsung (tidak bisa di-rollback), jadi tiap migrasi dijalankan terpisah
    migrationsTransactionMode: 'each',
  };
}
