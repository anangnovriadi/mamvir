import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Document } from '../documents/document.entity.js';
import { startDeliverableCountdown } from '../documents/file-retention.js';
import { closedAtFor, OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { TaskStatus } from '../tasks/task-status.enum.js';
import { Task } from '../tasks/task.entity.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import { Invoice } from './invoice.entity.js';

@Injectable()
export class InvoicesRepository {
  constructor(
    @InjectRepository(Invoice) private readonly invoices: Repository<Invoice>,
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Document)
    private readonly documents: Repository<Document>,
  ) {}

  private baseQuery() {
    return this.invoices
      .createQueryBuilder('invoice')
      .innerJoinAndSelect('invoice.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user');
  }

  findOne(id: string) {
    return this.baseQuery().where('invoice.id = :id', { id }).getOne();
  }

  findPage(options: {
    page: number;
    limit: number;
    status?: InvoiceStatus;
    search?: string;
    /** Isi untuk user: hanya tagihan dari pesanannya. */
    userId?: string;
  }) {
    const query = this.baseQuery()
      .orderBy('invoice.createdAt', 'DESC')
      .addOrderBy('invoice.id', 'ASC')
      .skip((options.page - 1) * options.limit)
      .take(options.limit);
    if (options.userId)
      query.andWhere('order.userId = :userId', { userId: options.userId });
    if (options.status)
      query.andWhere('invoice.status = :status', { status: options.status });
    if (options.search) {
      query.andWhere(
        '(invoice.code LIKE :search OR order.code LIKE :search OR user.name LIKE :search OR user.email LIKE :search)',
        { search: `%${options.search.replace(/[\\%_]/g, '\\$&')}%` },
      );
    }
    return query.getManyAndCount();
  }

  /**
   * Jumlah dan nominal per status. Untuk Pembayaran Awal, nominalnya sisa yang belum
   * dibayar (Pembayaran Akhir).
   */
  async summary(userId?: string) {
    const query = this.invoices
      .createQueryBuilder('invoice')
      .innerJoin('invoice.order', 'order')
      .select('invoice.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(invoice.amount), 0)', 'amount')
      .addSelect(
        'COALESCE(SUM(invoice.amount - invoice.initialAmount), 0)',
        'remaining',
      )
      .addSelect('COALESCE(SUM(invoice.initialAmount), 0)', 'received')
      .groupBy('invoice.status');
    if (userId) query.where('order.userId = :userId', { userId });
    const rows = await query.getRawMany<{
      status: InvoiceStatus;
      count: string;
      amount: string;
      remaining: string;
      received: string;
    }>();
    const pick = (status: InvoiceStatus, field: 'amount' | 'remaining') => {
      const row = rows.find((r) => r.status === status);
      // COUNT dan SUM dari MariaDB datang sebagai string
      return {
        count: Number(row?.count ?? 0),
        amount: Number(row?.[field] ?? 0),
      };
    };
    return {
      unpaid: pick(InvoiceStatus.Unpaid, 'amount'),
      partial: {
        ...pick(InvoiceStatus.Partial, 'remaining'),
        /** Pembayaran Awal yang sudah diterima dari tagihan ini. */
        received: Number(
          rows.find((r) => r.status === InvoiceStatus.Partial)?.received ?? 0,
        ),
      },
      paid: pick(InvoiceStatus.Paid, 'amount'),
      void: pick(InvoiceStatus.Void, 'amount'),
    };
  }

  /**
   * Update bersyarat: hanya bila status tagihan masih `from` (bawaan: belum bayar),
   * agar pembayaran ganda atau tagihan yang dibatalkan tidak ikut berubah.
   */
  async update(
    id: string,
    changes: Partial<
      Pick<
        Invoice,
        | 'status'
        | 'amount'
        | 'paidAt'
        | 'paymentMethod'
        | 'gatewayFee'
        | 'initialAmount'
        | 'initialPaidAt'
      >
    >,
    from: InvoiceStatus = InvoiceStatus.Unpaid,
  ) {
    const result = await this.invoices
      .createQueryBuilder()
      .update(Invoice)
      .set(changes)
      .where('id = :id AND status = :from', { id, from })
      .execute();
    return (result.affected ?? 0) > 0;
  }

  /** Ubah status pesanan hanya dari status tertentu (mis. Menunggu ke Dikerjakan). */
  async moveOrder(orderId: string, from: OrderStatus[], to: OrderStatus) {
    await this.orders.update(
      { id: orderId, status: In(from) },
      { status: to, closedAt: closedAtFor(to) },
    );
  }

  /** File hasil terbuka setelah Pembayaran Akhir: masa simpannya mulai dihitung. */
  startDeliverableCountdown(orderId: string, from: Date) {
    return startDeliverableCountdown(this.documents, orderId, from);
  }

  /** Pesanan yang baru lunas mendapat satu tugas awal untuk admin, jika belum punya tugas. */
  async ensureInitialTask(orderId: string, title: string) {
    if ((await this.tasks.countBy({ orderId })) > 0) return;
    await this.tasks.insert({ orderId, title, status: TaskStatus.Todo });
  }
}
