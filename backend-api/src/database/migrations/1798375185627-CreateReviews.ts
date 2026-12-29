import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReviews1798375185627 implements MigrationInterface {
  name = 'CreateReviews1798375185627';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`reviews\` (
        \`id\` uuid NOT NULL,
        \`order_id\` uuid NOT NULL,
        \`user_id\` uuid NOT NULL,
        \`rating\` tinyint UNSIGNED NOT NULL,
        \`comment\` varchar(1000) NULL,
        \`is_published\` tinyint NOT NULL DEFAULT 0,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`UQ_reviews_order_id\` (\`order_id\`),
        INDEX \`IDX_reviews_user_id\` (\`user_id\`),
        INDEX \`IDX_reviews_published_created_at\` (\`is_published\`, \`created_at\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_reviews_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_reviews_user_id\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`reviews\``);
  }
}
