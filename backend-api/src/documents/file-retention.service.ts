import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, LessThanOrEqual, Repository } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { DocumentSource } from './document-source.enum.js';
import { DocumentStorage } from './document-storage.service.js';
import { Document } from './document.entity.js';
import { KEEP_DAYS } from './file-retention.js';

const LOCK_NAME = 'mamvir_file_retention';
const BATCH_SIZE = 200;

/**
 * Hapus otomatis isi file yang masa simpannya berakhir, setiap malam.
 * Data dokumen tetap ada dengan tanda dihapus; pesanan dan riwayat diskusi tidak berubah.
 */
@Injectable()
export class FileRetentionService {
  private readonly logger = new Logger(FileRetentionService.name);

  constructor(
    @InjectRepository(Document)
    private readonly documents: Repository<Document>,
    private readonly storage: DocumentStorage,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  @Cron('0 2 * * *', { timeZone: 'Asia/Jakarta' })
  async nightly() {
    const deleted = await this.withLock(() => this.run());
    if (deleted)
      this.logger.log(`Masa simpan berakhir: ${deleted} file dihapus`);
  }

  async run(now = new Date()) {
    await this.startMissedCountdowns(now);
    let deleted = 0;
    const seen = new Set<string>();
    for (;;) {
      const files = await this.documents.find({
        select: { id: true, storedName: true },
        where: { expiresAt: LessThanOrEqual(now), fileDeletedAt: IsNull() },
        order: { expiresAt: 'ASC' },
        take: BATCH_SIZE,
      });
      // berhenti bila batch berisi file yang sudah diproses (tanda dihapus gagal tersimpan)
      if (!files.length || files.some((file) => seen.has(file.id)))
        return deleted;
      files.forEach((file) => seen.add(file.id));
      try {
        // hapus dari penyimpanan dulu; bila gagal, tanda dihapus tidak dipasang dan dicoba lagi besok
        await this.storage.remove(files.map((file) => file.storedName));
      } catch (error) {
        this.logger.error('Gagal menghapus file dari penyimpanan', error);
        return deleted;
      }
      await this.documents.update(
        { id: In(files.map((file) => file.id)) },
        { fileDeletedAt: now },
      );
      deleted += files.length;
    }
  }

  /**
   * Jaring pengaman: file hasil yang masih belum dihitung padahal tagihan sudah lunas atau pesanan
   * dibatalkan (mis. diunggah tepat saat Pembayaran Akhir masuk) mulai dihitung sekarang.
   */
  private startMissedCountdowns(now: Date) {
    return this.dataSource.query(
      `UPDATE documents d
         INNER JOIN orders o ON o.id = d.order_id
         LEFT JOIN invoices i ON i.order_id = o.id
       SET d.expires_at = DATE_ADD(GREATEST(d.created_at, COALESCE(i.paid_at, ?)), INTERVAL ? DAY)
       WHERE d.source = ? AND d.expires_at IS NULL AND d.file_deleted_at IS NULL
         AND (i.status = ? OR o.status = ?)`,
      [
        now,
        KEEP_DAYS,
        DocumentSource.Deliverable,
        InvoiceStatus.Paid,
        OrderStatus.Cancelled,
      ],
    );
  }

  /** Satu proses saja yang berjalan, walau API dijalankan lebih dari satu. */
  private async withLock<T>(task: () => Promise<T>): Promise<T | null> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      const [row] = (await runner.query('SELECT GET_LOCK(?, 0) AS locked', [
        LOCK_NAME,
      ])) as { locked: number | string | null }[];
      if (Number(row?.locked) !== 1) return null;
      try {
        return await task();
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
      }
    } finally {
      await runner.release();
    }
  }
}
