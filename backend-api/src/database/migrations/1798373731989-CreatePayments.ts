import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePayments1798373731989 implements MigrationInterface {
  name = 'CreatePayments1798373731989';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`payment_methods\` (
        \`id\` uuid NOT NULL,
        \`type\` varchar(10) NOT NULL,
        \`provider\` varchar(50) NOT NULL,
        \`account_number\` varchar(50) NULL,
        \`account_name\` varchar(100) NULL,
        \`qris_stored_name\` varchar(100) NULL,
        \`qris_mime_type\` varchar(100) NULL,
        \`is_active\` tinyint NOT NULL DEFAULT 1,
        \`sort_order\` int NOT NULL DEFAULT 0,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_payment_methods_active_sort\` (\`is_active\`, \`sort_order\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`payment_confirmations\` (
        \`id\` uuid NOT NULL,
        \`invoice_id\` uuid NOT NULL,
        \`user_id\` uuid NOT NULL,
        \`document_id\` uuid NULL,
        \`payment_method_id\` uuid NULL,
        \`status\` varchar(10) NOT NULL DEFAULT 'pending',
        \`note\` varchar(500) NULL,
        \`reject_reason\` varchar(500) NULL,
        \`reviewed_by_id\` uuid NULL,
        \`reviewed_at\` datetime(6) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_payment_confirmations_invoice_id\` (\`invoice_id\`),
        INDEX \`IDX_payment_confirmations_status\` (\`status\`),
        INDEX \`IDX_payment_confirmations_user_id\` (\`user_id\`),
        INDEX \`IDX_payment_confirmations_document_id\` (\`document_id\`),
        INDEX \`IDX_payment_confirmations_payment_method_id\` (\`payment_method_id\`),
        INDEX \`IDX_payment_confirmations_reviewed_by_id\` (\`reviewed_by_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_payment_confirmations_invoice_id\` FOREIGN KEY (\`invoice_id\`) REFERENCES \`invoices\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_payment_confirmations_user_id\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_payment_confirmations_document_id\` FOREIGN KEY (\`document_id\`) REFERENCES \`documents\` (\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_payment_confirmations_payment_method_id\` FOREIGN KEY (\`payment_method_id\`) REFERENCES \`payment_methods\` (\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_payment_confirmations_reviewed_by_id\` FOREIGN KEY (\`reviewed_by_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`payment_confirmations\``);
    await queryRunner.query(`DROP TABLE \`payment_methods\``);
  }
}
