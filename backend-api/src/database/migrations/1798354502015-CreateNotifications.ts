import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNotifications1798354502015 implements MigrationInterface {
  name = 'CreateNotifications1798354502015';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`notifications\` (
        \`id\` uuid NOT NULL,
        \`user_id\` uuid NOT NULL,
        \`type\` varchar(30) NOT NULL,
        \`title\` varchar(150) NOT NULL,
        \`body\` varchar(500) NOT NULL,
        \`order_id\` uuid NULL,
        \`read_at\` datetime(6) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        INDEX \`IDX_notifications_user_id_created_at\` (\`user_id\`, \`created_at\`),
        INDEX \`IDX_notifications_user_id_read_at\` (\`user_id\`, \`read_at\`),
        INDEX \`IDX_notifications_order_id\` (\`order_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_notifications_user_id\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_notifications_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`notifications\``);
  }
}
