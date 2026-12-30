import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Deskripsi layanan ditegaskan sebagai pendampingan (bukan pembuatan skripsi),
 * sama dengan teks di landing page.
 */
const COPY: [name: string, before: string, after: string][] = [
  [
    'Paket Seminar Proposal',
    'Dari pendahuluan sampai metode penelitian',
    'Bimbingan bertahap dari pendahuluan sampai metode penelitian',
  ],
  [
    'Paket Sidang',
    'Dari pendahuluan sampai kesimpulan',
    'Bimbingan bertahap dari pendahuluan sampai kesimpulan',
  ],
  [
    'Olah Data Penelitian',
    'JASP, Jamovi, dan RStudio',
    'JASP, Jamovi, atau RStudio, beserta penjelasan hasilnya',
  ],
  [
    'Data Entry',
    'Input data skala dan kuesioner siap diolah',
    'Input data skala dan kuesioner dari responden Anda',
  ],
];

export class ServiceCopyPendampingan1798620000000 implements MigrationInterface {
  name = 'ServiceCopyPendampingan1798620000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // hanya mengganti teks bawaan; deskripsi yang sudah diubah admin dibiarkan
    for (const [name, before, after] of COPY) {
      await queryRunner.query(
        'UPDATE `services` SET `description` = ? WHERE `name` = ? AND `description` = ?',
        [after, name, before],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [name, before, after] of COPY) {
      await queryRunner.query(
        'UPDATE `services` SET `description` = ? WHERE `name` = ? AND `description` = ?',
        [before, name, after],
      );
    }
  }
}
