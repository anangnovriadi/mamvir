import { MigrationInterface, QueryRunner } from 'typeorm';
import { CreatePayments1798373731989 } from './1798373731989-CreatePayments.js';

/** Semua pembayaran lewat Duitku: transfer manual (metode dan bukti transfer) dihapus. */

export class DuitkuPayments1798443784757 implements MigrationInterface {
  name = 'DuitkuPayments1798443784757';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`payment_transactions\` (\`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`id\` uuid NOT NULL, \`invoice_id\` uuid NOT NULL, \`merchant_order_id\` varchar(50) NOT NULL, \`reference\` varchar(50) NOT NULL, \`payment_url\` varchar(255) NOT NULL, \`amount\` int UNSIGNED NOT NULL, \`status\` varchar(10) NOT NULL DEFAULT 'pending', \`payment_code\` varchar(5) NULL, \`fee\` int UNSIGNED NOT NULL DEFAULT '0', \`expires_at\` datetime(6) NOT NULL, \`paid_at\` datetime(6) NULL, UNIQUE INDEX \`UQ_payment_transactions_merchant_order_id\` (\`merchant_order_id\`), INDEX \`IDX_payment_transactions_invoice_status\` (\`invoice_id\`, \`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` ADD CONSTRAINT \`FK_payment_transactions_invoice_id\` FOREIGN KEY (\`invoice_id\`) REFERENCES \`invoices\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`DROP TABLE \`payment_confirmations\``);
    await queryRunner.query(`DROP TABLE \`payment_methods\``);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await new CreatePayments1798373731989().up(queryRunner);
    await queryRunner.query(
      `ALTER TABLE \`payment_transactions\` DROP FOREIGN KEY \`FK_payment_transactions_invoice_id\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_payment_transactions_invoice_status\` ON \`payment_transactions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`UQ_payment_transactions_merchant_order_id\` ON \`payment_transactions\``,
    );
    await queryRunner.query(`DROP TABLE \`payment_transactions\``);
  }
}
