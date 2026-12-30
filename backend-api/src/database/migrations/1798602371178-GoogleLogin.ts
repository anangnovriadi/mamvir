import { MigrationInterface, QueryRunner } from 'typeorm';

/** Masuk dan daftar dengan Google: ID akun Google, dan password opsional untuk akun Google. */
export class GoogleLogin1798602371178 implements MigrationInterface {
  name = 'GoogleLogin1798602371178';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`google_id\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_users_google_id\` ON \`users\` (\`google_id\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` CHANGE \`password_hash\` \`password_hash\` varchar(255) NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`users\` CHANGE \`password_hash\` \`password_hash\` varchar(255) NOT NULL`,
    );
    await queryRunner.query(`DROP INDEX \`UQ_users_google_id\` ON \`users\``);
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`google_id\``);
  }
}
