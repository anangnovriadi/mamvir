import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Landing page kini menampilkan ulasan rating 4 ke atas secara otomatis, tanpa dipilih admin. */
export class DropReviewPublished1798380000000 implements MigrationInterface {
  name = 'DropReviewPublished1798380000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_reviews_published_created_at\` ON \`reviews\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`reviews\` DROP COLUMN \`is_published\``,
    );
    await queryRunner.query(
      `CREATE INDEX \`IDX_reviews_rating_created_at\` ON \`reviews\` (\`rating\`, \`created_at\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_reviews_rating_created_at\` ON \`reviews\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`reviews\` ADD \`is_published\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `CREATE INDEX \`IDX_reviews_published_created_at\` ON \`reviews\` (\`is_published\`, \`created_at\`)`,
    );
  }
}
