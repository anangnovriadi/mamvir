import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Pembayaran dua tahap untuk layanan selain Tutoring: Pembayaran Awal 50% dan Pembayaran Akhir
 * yang membuka file hasil.
 */
export class InstallmentPayments1798506580794 implements MigrationInterface {
  name = 'InstallmentPayments1798506580794';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`invoices\` ADD \`installment\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`invoices\` ADD \`initial_amount\` int UNSIGNED NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`invoices\` ADD \`initial_paid_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`orders\` ADD \`delivered_at\` datetime(6) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` ADD \`stage\` varchar(10) NOT NULL DEFAULT 'full'`,
    );
    // tagihan yang belum dibayar ikut skema dua tahap; yang sudah lunas tetap pembayaran tunggal
    await queryRunner.query(
      `UPDATE \`invoices\` i JOIN \`orders\` o ON o.\`id\` = i.\`order_id\` JOIN \`services\` s ON s.\`id\` = o.\`service_id\` SET i.\`installment\` = 1 WHERE s.\`category\` <> 'tutoring' AND i.\`status\` = 'unpaid'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` DROP COLUMN \`stage\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`orders\` DROP COLUMN \`delivered_at\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`invoices\` DROP COLUMN \`initial_paid_at\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`invoices\` DROP COLUMN \`initial_amount\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`invoices\` DROP COLUMN \`installment\``,
    );
  }
}
