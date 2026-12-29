import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Hapus otomatis file pesanan: kapan pesanan ditutup, pengingat ke user, dan tanda file dihapus.
 * Pesanan lama yang sudah selesai atau batal memakai updated_at sebagai waktu ditutup.
 */
export class FileRetention1798536037268 implements MigrationInterface {
  name = 'FileRetention1798536037268';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`orders\` ADD \`closed_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`orders\` ADD \`files_reminded_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`file_deleted_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `UPDATE \`orders\` SET \`closed_at\` = \`updated_at\` WHERE \`status\` IN ('completed', 'cancelled')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP COLUMN \`file_deleted_at\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`orders\` DROP COLUMN \`files_reminded_at\``,
    );
    await queryRunner.query(`ALTER TABLE \`orders\` DROP COLUMN \`closed_at\``);
  }
}
