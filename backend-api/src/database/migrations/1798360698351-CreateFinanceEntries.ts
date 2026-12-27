import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFinanceEntries1798360698351 implements MigrationInterface {
  name = 'CreateFinanceEntries1798360698351';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`finance_entries\` (
        \`id\` uuid NOT NULL,
        \`type\` varchar(10) NOT NULL,
        \`category\` varchar(30) NOT NULL,
        \`description\` varchar(150) NOT NULL,
        \`amount\` int UNSIGNED NOT NULL,
        \`occurred_on\` date NOT NULL,
        \`notes\` varchar(500) NULL,
        \`created_by_id\` uuid NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_finance_entries_occurred_on\` (\`occurred_on\`),
        INDEX \`IDX_finance_entries_type_occurred_on\` (\`type\`, \`occurred_on\`),
        INDEX \`IDX_finance_entries_created_by_id\` (\`created_by_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_finance_entries_created_by_id\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`finance_entries\``);
  }
}
