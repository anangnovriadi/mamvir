import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateServicesAndOrders1798345420270 implements MigrationInterface {
  name = 'CreateServicesAndOrders1798345420270';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`services\` (
        \`id\` smallint NOT NULL AUTO_INCREMENT,
        \`category\` varchar(30) NOT NULL,
        \`name\` varchar(100) NOT NULL,
        \`description\` varchar(255) NULL,
        \`price\` int UNSIGNED NOT NULL,
        \`unit\` varchar(20) NOT NULL,
        \`is_active\` tinyint NOT NULL DEFAULT 1,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_services_category\` (\`category\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    // katalog layanan awal (harga mulai, sama dengan landing page); bisa diubah lewat migrasi berikutnya
    await queryRunner.query(`
      INSERT INTO \`services\` (\`category\`, \`name\`, \`description\`, \`price\`, \`unit\`) VALUES
        ('expert_judgement', 'Alat Ukur Psikologi', 'Untuk skala baru maupun adaptasi', 10000, 'item'),
        ('expert_judgement', 'Kesesuaian Indikator', 'Cek setiap item dengan aspek dan indikatornya', 10000, 'item'),
        ('expert_judgement', 'Review Bahasa Item', 'Kalimat jelas dan mudah dipahami responden', 10000, 'item'),
        ('expert_judgement', 'Saran Perbaikan Item', 'Masukan revisi untuk item yang kurang tepat', 10000, 'item'),
        ('expert_judgement', 'Lembar Penilaian Ahli', 'Hasil penilaian siap dilampirkan', 10000, 'item'),
        ('tutoring', 'Bimbingan 1-on-1', 'Pendampingan bertahap per bagian skripsi', 100000, 'sesi'),
        ('tutoring', 'Simulasi Sidang', 'Seminar proposal, seminar hasil, dan sidang akhir', 100000, 'sesi'),
        ('tutoring', 'Pencarian Ide Judul', 'Topik psikologi untuk skripsi dan tesis', 100000, 'sesi'),
        ('tutoring', 'Paket Seminar Proposal', 'Dari pendahuluan sampai metode penelitian', 100000, 'sesi'),
        ('tutoring', 'Paket Sidang', 'Dari pendahuluan sampai kesimpulan', 100000, 'sesi'),
        ('editorial', 'Proofreading', 'Ejaan, tata bahasa, dan kejelasan kalimat', 5000, 'halaman'),
        ('editorial', 'Template Formatting', 'Sesuai pedoman kampus dan gaya APA', 5000, 'halaman'),
        ('editorial', 'Data Entry', 'Input data skala dan kuesioner siap diolah', 5000, 'halaman'),
        ('editorial', 'Cleaning Data', 'Cek data kosong, tidak valid, dan outlier', 5000, 'halaman'),
        ('editorial', 'Olah Data Penelitian', 'JASP, Jamovi, dan RStudio', 5000, 'halaman')
    `);

    await queryRunner.query(`
      CREATE TABLE \`orders\` (
        \`id\` uuid NOT NULL,
        \`code\` varchar(12) NOT NULL,
        \`user_id\` uuid NOT NULL,
        \`service_id\` smallint NOT NULL,
        \`status\` varchar(20) NOT NULL DEFAULT 'pending',
        \`notes\` text NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`UQ_orders_code\` (\`code\`),
        INDEX \`IDX_orders_user_id_created_at\` (\`user_id\`, \`created_at\`),
        INDEX \`IDX_orders_service_id\` (\`service_id\`),
        INDEX \`IDX_orders_status\` (\`status\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_orders_user_id\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_orders_service_id\` FOREIGN KEY (\`service_id\`) REFERENCES \`services\` (\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`order_messages\` (
        \`id\` uuid NOT NULL,
        \`order_id\` uuid NOT NULL,
        \`sender_id\` uuid NOT NULL,
        \`body\` text NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        INDEX \`IDX_order_messages_order_id_created_at\` (\`order_id\`, \`created_at\`),
        INDEX \`IDX_order_messages_sender_id\` (\`sender_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_order_messages_order_id\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_order_messages_sender_id\` FOREIGN KEY (\`sender_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`order_messages\``);
    await queryRunner.query(`DROP TABLE \`orders\``);
    await queryRunner.query(`DROP TABLE \`services\``);
  }
}
