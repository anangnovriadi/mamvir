import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchedules1798348473193 implements MigrationInterface {
  name = 'CreateSchedules1798348473193';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`schedules\` (
        \`id\` uuid NOT NULL,
        \`order_id\` uuid NOT NULL,
        \`title\` varchar(150) NOT NULL,
        \`starts_at\` datetime NOT NULL,
        \`duration_minutes\` smallint UNSIGNED NOT NULL,
        \`mode\` varchar(10) NOT NULL,
        \`location\` varchar(500) NULL,
        \`notes\` text NULL,
        \`status\` varchar(20) NOT NULL DEFAULT 'scheduled',
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_schedules_starts_at\` (\`starts_at\`),
        INDEX \`IDX_schedules_order_id\` (\`order_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_schedules_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`schedules\``);
  }
}
