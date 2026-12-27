import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRolesAndUsers1798344327137 implements MigrationInterface {
  name = 'CreateRolesAndUsers1798344327137';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`roles\` (
        \`id\` smallint NOT NULL AUTO_INCREMENT,
        \`name\` varchar(50) NOT NULL,
        \`description\` varchar(255) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`UQ_roles_name\` (\`name\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    // role adalah data acuan yang dibutuhkan aplikasi, jadi ikut dibuat di migrasi
    await queryRunner.query(`
      INSERT INTO \`roles\` (\`name\`, \`description\`) VALUES
        ('admin', 'Tim internal Mamvir'),
        ('user', 'Mahasiswa yang mendaftar')
    `);

    await queryRunner.query(`
      CREATE TABLE \`users\` (
        \`id\` uuid NOT NULL,
        \`name\` varchar(100) NOT NULL,
        \`email\` varchar(255) NOT NULL,
        \`password_hash\` varchar(255) NOT NULL,
        \`role_id\` smallint NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`UQ_users_email\` (\`email\`),
        INDEX \`IDX_users_role_id\` (\`role_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_users_role_id\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\` (\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`users\``);
    await queryRunner.query(`DROP TABLE \`roles\``);
  }
}
