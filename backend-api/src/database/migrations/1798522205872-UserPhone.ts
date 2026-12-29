import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Nomor WhatsApp opsional di profil. */
export class UserPhone1798522205872 implements MigrationInterface {
  name = 'UserPhone1798522205872';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`phone\` varchar(20) NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`phone\``);
  }
}
