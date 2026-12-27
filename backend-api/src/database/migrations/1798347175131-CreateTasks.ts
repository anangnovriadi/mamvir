import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTasks1798347175131 implements MigrationInterface {
  name = 'CreateTasks1798347175131';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`tasks\` (
        \`id\` uuid NOT NULL,
        \`order_id\` uuid NOT NULL,
        \`title\` varchar(200) NOT NULL,
        \`status\` varchar(20) NOT NULL DEFAULT 'todo',
        \`due_date\` date NULL,
        \`completed_at\` datetime(6) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_tasks_order_id\` (\`order_id\`),
        INDEX \`IDX_tasks_status_due_date\` (\`status\`, \`due_date\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_tasks_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    // pesanan yang sudah lunas sebelum fitur ini ikut mendapat tugas awal
    await queryRunner.query(`
      INSERT INTO \`tasks\` (\`id\`, \`order_id\`, \`title\`, \`status\`)
      SELECT UUID(), o.\`id\`, CONCAT('Kerjakan ', s.\`name\`), 'todo'
      FROM \`orders\` o
      JOIN \`invoices\` i ON i.\`order_id\` = o.\`id\` AND i.\`status\` = 'paid'
      JOIN \`services\` s ON s.\`id\` = o.\`service_id\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`tasks\``);
  }
}
