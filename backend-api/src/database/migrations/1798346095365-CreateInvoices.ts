import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInvoices1798346095365 implements MigrationInterface {
  name = 'CreateInvoices1798346095365';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`invoices\` (
        \`id\` uuid NOT NULL,
        \`code\` varchar(12) NOT NULL,
        \`order_id\` uuid NOT NULL,
        \`amount\` int UNSIGNED NOT NULL,
        \`status\` varchar(10) NOT NULL DEFAULT 'unpaid',
        \`paid_at\` datetime(6) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`UQ_invoices_code\` (\`code\`),
        UNIQUE INDEX \`REL_ea83c3b911906a3578de2340fd\` (\`order_id\`),
        INDEX \`IDX_invoices_status\` (\`status\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_invoices_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    // pesanan yang sudah ada ikut dibuatkan tagihan, tanpa mengubah data pesanan
    await queryRunner.query(`
      INSERT INTO \`invoices\` (\`id\`, \`code\`, \`order_id\`, \`amount\`, \`status\`)
      SELECT UUID(),
             CONCAT('INV-', UPPER(SUBSTRING(REPLACE(UUID(), '-', ''), 1, 6))),
             o.\`id\`,
             s.\`price\`,
             IF(o.\`status\` = 'cancelled', 'void', 'unpaid')
      FROM \`orders\` o
      JOIN \`services\` s ON s.\`id\` = o.\`service_id\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`invoices\``);
  }
}
