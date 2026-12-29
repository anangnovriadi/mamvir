import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRescheduleRequests1798375805497 implements MigrationInterface {
  name = 'CreateRescheduleRequests1798375805497';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`reschedule_requests\` (
        \`id\` uuid NOT NULL,
        \`schedule_id\` uuid NOT NULL,
        \`user_id\` uuid NOT NULL,
        \`proposed_starts_at\` datetime(6) NOT NULL,
        \`reason\` varchar(500) NULL,
        \`status\` varchar(10) NOT NULL DEFAULT 'pending',
        \`response_note\` varchar(500) NULL,
        \`reviewed_by_id\` uuid NULL,
        \`reviewed_at\` datetime(6) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_reschedule_requests_schedule_status\` (\`schedule_id\`, \`status\`),
        INDEX \`IDX_reschedule_requests_user_id\` (\`user_id\`),
        INDEX \`IDX_reschedule_requests_reviewed_by_id\` (\`reviewed_by_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_reschedule_requests_schedule_id\` FOREIGN KEY (\`schedule_id\`) REFERENCES \`schedules\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_reschedule_requests_user_id\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_reschedule_requests_reviewed_by_id\` FOREIGN KEY (\`reviewed_by_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`reschedule_requests\``);
  }
}
