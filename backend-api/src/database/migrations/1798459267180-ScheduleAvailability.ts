import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Jam tersedia mingguan yang diatur admin, diisi bawaan: malam hari kerja dan Sabtu. */
export class ScheduleAvailability1798459267180 implements MigrationInterface {
  name = 'ScheduleAvailability1798459267180';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`schedule_availability\` (\`id\` smallint UNSIGNED NOT NULL AUTO_INCREMENT, \`weekday\` tinyint UNSIGNED NOT NULL, \`start_time\` char(5) NOT NULL, UNIQUE INDEX \`UQ_schedule_availability_weekday_time\` (\`weekday\`, \`start_time\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    // sama dengan DEFAULT_AVAILABILITY di availability.service.ts
    await queryRunner.query(
      `INSERT INTO \`schedule_availability\` (\`weekday\`, \`start_time\`) VALUES
        (1, '19:00'), (1, '20:00'), (2, '19:00'), (2, '20:00'), (3, '19:00'), (3, '20:00'),
        (4, '19:00'), (4, '20:00'), (5, '19:00'), (5, '20:00'),
        (6, '09:00'), (6, '10:00'), (6, '13:00'), (6, '14:00')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`schedule_availability\``);
  }
}
