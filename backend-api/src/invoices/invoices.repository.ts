import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskStatus } from '../tasks/task-status.enum.js';
import { Task } from '../tasks/task.entity.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import { Invoice } from './invoice.entity.js';

@Injectable()
export class InvoicesRepository {
  constructor(
    @InjectRepository(Invoice) private readonly invoices: Repository<Invoice>,
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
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
  }) {
    const query = this.baseQuery()
      .orderBy('invoice.createdAt', 'DESC')
      .addOrderBy('invoice.id', 'ASC')
      .skip((options.page - 1) * options.limit)
      .take(options.limit);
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

  /** Jumlah dan total nominal per status. */
  async summary() {
    const rows = await this.invoices
      .createQueryBuilder('invoice')
      .select('invoice.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(invoice.amount), 0)', 'amount')
      .groupBy('invoice.status')
      .getRawMany<{ status: InvoiceStatus; count: string; amount: string }>();
    const pick = (status: InvoiceStatus) => {
      const row = rows.find((r) => r.status === status);
      // COUNT dan SUM dari MariaDB datang sebagai string
      return {
        count: Number(row?.count ?? 0),
        amount: Number(row?.amount ?? 0),
      };
    };
    return {
      unpaid: pick(InvoiceStatus.Unpaid),
      paid: pick(InvoiceStatus.Paid),
    };
  }

  /** Update bersyarat: tagihan yang dibatalkan (void) tidak bisa diubah. */
  async update(
    id: string,
    changes: Partial<
      Pick<
        Invoice,
        'status' | 'amount' | 'paidAt' | 'paymentMethod' | 'gatewayFee'
      >
    >,
  ) {
    const result = await this.invoices
      .createQueryBuilder()
      .update(Invoice)
      .set(changes)
      .where('id = :id AND status <> :void', { id, void: InvoiceStatus.Void })
      .execute();
    return (result.affected ?? 0) > 0;
  }

  /** Pesanan yang baru lunas mendapat satu tugas awal untuk admin, jika belum punya tugas. */
  async ensureInitialTask(orderId: string, title: string) {
    if ((await this.tasks.countBy({ orderId })) > 0) return;
    await this.tasks.insert({ orderId, title, status: TaskStatus.Todo });
  }
}
