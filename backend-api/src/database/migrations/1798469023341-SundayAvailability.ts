import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Minggu ikut buka secara bawaan, jamnya sama dengan Sabtu. */
export class SundayAvailability1798469023341 implements MigrationInterface {
  name = 'SundayAvailability1798469023341';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT IGNORE INTO \`schedule_availability\` (\`weekday\`, \`start_time\`) VALUES (7, '09:00'), (7, '10:00'), (7, '13:00'), (7, '14:00')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM \`schedule_availability\` WHERE \`weekday\` = 7`,
    );
  }
}
