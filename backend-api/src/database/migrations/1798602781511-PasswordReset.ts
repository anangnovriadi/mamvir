import { MigrationInterface, QueryRunner } from 'typeorm';

/** Lupa password: token atur ulang (hanya hash SHA-256 yang disimpan), sekali pakai. */

export class PasswordReset1798602781511 implements MigrationInterface {
  name = 'PasswordReset1798602781511';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`password_reset_tokens\` (\`id\` uuid NOT NULL, \`user_id\` uuid NOT NULL, \`token_hash\` char(64) NOT NULL, \`expires_at\` datetime(6) NOT NULL, \`used_at\` datetime(6) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_password_reset_tokens_user_id\` (\`user_id\`), UNIQUE INDEX \`UQ_password_reset_tokens_token_hash\` (\`token_hash\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_tokens\` ADD CONSTRAINT \`FK_password_reset_tokens_user_id\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`password_reset_tokens\` DROP FOREIGN KEY \`FK_password_reset_tokens_user_id\``,
    );
    await queryRunner.query(
      `DROP INDEX \`UQ_password_reset_tokens_token_hash\` ON \`password_reset_tokens\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_password_reset_tokens_user_id\` ON \`password_reset_tokens\``,
    );
    await queryRunner.query(`DROP TABLE \`password_reset_tokens\``);
  }
}
