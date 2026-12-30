import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Pesanan Tutoring yang sudah lunas dulu tetap Menunggu Konfirmasi. Kini pembayaran pertama
 * selalu memulai pengerjaan, jadi pesanan lama yang sudah dibayar ikut dipindah ke Berjalan.
 */
export class PaidOrdersInProgress1798630000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.query(
      `UPDATE orders o JOIN invoices i ON i.order_id = o.id
       SET o.status = 'in_progress'
       WHERE o.status = 'pending' AND i.status IN ('partial', 'paid')`,
    );
  }

  async down() {
    // tidak dikembalikan: status Menunggu Konfirmasi untuk pesanan lunas memang keliru
  }
}
