import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPaymentFieldsToInvoices1798368259583 implements MigrationInterface {
  name = 'AddPaymentFieldsToInvoices1798368259583';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // tagihan lama dianggap dikonfirmasi manual: tanpa metode gateway dan tanpa potongan
    await queryRunner.query(`
      ALTER TABLE \`invoices\`
        ADD \`payment_method\` varchar(30) NULL,
        ADD \`gateway_fee\` int UNSIGNED NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`invoices\`
        DROP COLUMN \`gateway_fee\`,
        DROP COLUMN \`payment_method\`
    `);
  }
}
