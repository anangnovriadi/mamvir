import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDocuments1798347849489 implements MigrationInterface {
  name = 'CreateDocuments1798347849489';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`documents\` (
        \`id\` uuid NOT NULL,
        \`order_id\` uuid NOT NULL,
        \`uploader_id\` uuid NOT NULL,
        \`message_id\` uuid NULL,
        \`source\` varchar(30) NOT NULL,
        \`original_name\` varchar(255) NOT NULL,
        \`stored_name\` varchar(100) NOT NULL,
        \`mime_type\` varchar(150) NOT NULL,
        \`size\` int UNSIGNED NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        INDEX \`IDX_documents_order_id\` (\`order_id\`),
        INDEX \`IDX_documents_uploader_id\` (\`uploader_id\`),
        INDEX \`IDX_documents_message_id\` (\`message_id\`),
        INDEX \`IDX_documents_created_at\` (\`created_at\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_documents_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_documents_uploader_id\` FOREIGN KEY (\`uploader_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_documents_message_id\` FOREIGN KEY (\`message_id\`) REFERENCES \`order_messages\` (\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`documents\``);
  }
}
