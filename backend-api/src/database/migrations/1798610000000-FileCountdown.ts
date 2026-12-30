import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Masa simpan per file: dihitung 30 hari sejak diunggah, tanpa pengingat.
 * File hasil dihitung sejak terbuka (Pembayaran Akhir) atau sejak pesanan dibatalkan.
 */
export class FileCountdown1798610000000 implements MigrationInterface {
  name = 'FileCountdown1798610000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`expires_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX \`IDX_documents_expires_at\` ON \`documents\` (\`expires_at\`)`,
    );
    await queryRunner.query(
      `UPDATE \`documents\` SET \`expires_at\` = DATE_ADD(\`created_at\`, INTERVAL 30 DAY)
       WHERE \`source\` <> 'deliverable' AND \`file_deleted_at\` IS NULL`,
    );
    await queryRunner.query(
      `UPDATE \`documents\` d
         INNER JOIN \`orders\` o ON o.\`id\` = d.\`order_id\`
         LEFT JOIN \`invoices\` i ON i.\`order_id\` = o.\`id\`
       SET d.\`expires_at\` = DATE_ADD(GREATEST(d.\`created_at\`, COALESCE(i.\`paid_at\`, o.\`closed_at\`, d.\`created_at\`)), INTERVAL 30 DAY)
       WHERE d.\`source\` = 'deliverable' AND d.\`file_deleted_at\` IS NULL
         AND (i.\`status\` = 'paid' OR o.\`status\` = 'cancelled')`,
    );
    await queryRunner.query(
      `ALTER TABLE \`orders\` DROP COLUMN \`files_reminded_at\``,
    );
    await queryRunner.query(
      `DELETE FROM \`notifications\` WHERE \`type\` = 'files_expiring'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`orders\` ADD \`files_reminded_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_documents_expires_at\` ON \`documents\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP COLUMN \`expires_at\``,
    );
  }
}
