import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, IsNull, Repository } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { DocumentStorage } from './document-storage.service.js';
import { Document } from './document.entity.js';
import { filesExpireAt, REMIND_DAYS_BEFORE } from './file-retention.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCK_NAME = 'mamvir_file_retention';

/** Tanggal WIB untuk pesan ke user, mis. 5 Juli 2027. */
const wibDate = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

/**
 * Hapus otomatis isi file pesanan yang masa simpannya berakhir, setiap malam.
 * User diingatkan lebih dulu; data pesanan dan dokumen tetap ada dengan tanda dihapus.
 */
@Injectable()
export class FileRetentionService {
  private readonly logger = new Logger(FileRetentionService.name);

  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Document)
    private readonly documents: Repository<Document>,
    private readonly storage: DocumentStorage,
    private readonly notifications: NotificationsService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  @Cron('0 2 * * *', { timeZone: 'Asia/Jakarta' })
  async nightly() {
    const result = await this.withLock(() => this.run());
    if (result && (result.reminded || result.deleted)) {
      this.logger.log(
        `Masa simpan file: ${result.reminded} pesanan diingatkan, ${result.deleted} file dihapus`,
      );
    }
  }

  async run(now = new Date()) {
    let reminded = 0;
    let deleted = 0;
    for (const order of await this.candidates()) {
      const expireAt = filesExpireAt(order);
      if (!expireAt) continue;
      try {
        if (!order.filesRemindedAt) {
          if (
            expireAt.getTime() - now.getTime() <=
            REMIND_DAYS_BEFORE * DAY_MS
          ) {
            await this.remind(order, now);
            reminded++;
          }
        } else if (expireAt <= now) {
          deleted += await this.purge(order.id, now);
        }
      } catch (error) {
        // satu pesanan gagal tidak menghentikan yang lain; dicoba lagi malam berikutnya
        this.logger.error(`Gagal memproses file pesanan ${order.code}`, error);
      }
    }
    return { reminded, deleted };
  }

  /** Pesanan yang masih punya file dan sudah selesai, batal, atau menunggu Pembayaran Akhir. */
  private candidates() {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.service', 'service')
      .leftJoinAndSelect('order.invoice', 'invoice')
      .where((query) => {
        const files = query
          .subQuery()
          .select('1')
          .from(Document, 'document')
          .where('document.orderId = order.id')
          .andWhere('document.fileDeletedAt IS NULL')
          .getQuery();
        return `EXISTS ${files}`;
      })
      .andWhere(
        new Brackets((query) =>
          query
            .where('order.status IN (:...closed)', {
              closed: [OrderStatus.Completed, OrderStatus.Cancelled],
            })
            .orWhere(
              'invoice.status = :partial AND order.deliveredAt IS NOT NULL',
              { partial: InvoiceStatus.Partial },
            ),
        ),
      )
      .getMany();
  }

  private async remind(order: Order, now: Date) {
    await this.orders.update({ id: order.id }, { filesRemindedAt: now });
    order.filesRemindedAt = now;
    const deleteAt = filesExpireAt(order);
    await this.notifications.notify([order.userId], {
      type: NotificationType.FilesExpiring,
      title: 'File pesanan akan dihapus',
      body: `File pesanan ${order.code} (${order.service.name}) dihapus otomatis pada ${wibDate(deleteAt!)}. Unduh file yang masih Anda perlukan sebelum tanggal tersebut.`,
      orderId: order.id,
    });
  }

  private async purge(orderId: string, now: Date) {
    const files = await this.documents.find({
      select: { id: true, storedName: true },
      where: { orderId, fileDeletedAt: IsNull() },
    });
    if (!files.length) return 0;
    // hapus dari penyimpanan dulu; bila gagal, tanda dihapus tidak dipasang dan dicoba lagi
    await this.storage.remove(files.map((file) => file.storedName));
    await this.documents.update(
      { id: In(files.map((file) => file.id)) },
      { fileDeletedAt: now },
    );
    return files.length;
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
