import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Tanggal libur mentor yang diatur admin. */
export class ScheduleClosures1798469847662 implements MigrationInterface {
  name = 'ScheduleClosures1798469847662';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`schedule_closures\` (\`id\` smallint UNSIGNED NOT NULL AUTO_INCREMENT, \`date\` char(10) NOT NULL, \`note\` varchar(100) NULL, UNIQUE INDEX \`UQ_schedule_closures_date\` (\`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`UQ_schedule_closures_date\` ON \`schedule_closures\``,
    );
    await queryRunner.query(`DROP TABLE \`schedule_closures\``);
  }
}
