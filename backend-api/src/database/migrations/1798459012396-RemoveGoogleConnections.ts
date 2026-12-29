import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Akun Google mentor kini diatur lewat GOOGLE_REFRESH_TOKEN di .env, bukan dari dashboard. */
export class RemoveGoogleConnections1798459012396 implements MigrationInterface {
  name = 'RemoveGoogleConnections1798459012396';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`google_connections\` DROP FOREIGN KEY \`FK_google_connections_connected_by_id\``,
    );
    await queryRunner.query(`DROP TABLE \`google_connections\``);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`google_connections\` (\`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`id\` uuid NOT NULL, \`email\` varchar(255) NOT NULL, \`refresh_token\` text NOT NULL, \`connected_by_id\` uuid NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`google_connections\` ADD CONSTRAINT \`FK_google_connections_connected_by_id\` FOREIGN KEY (\`connected_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
