import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { isDuplicateEntry, randomCode } from '../database/db-utils.js';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { type SortOrder, sqlDirection } from '../database/sort.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { Task } from '../tasks/task.entity.js';
import { OrderMessage } from './order-message.entity.js';
import type { OrderSortField } from './dto/list-orders-query.dto.js';
import { OrderStatus } from './order-status.enum.js';
import { Order } from './order.entity.js';

type Scope = { userId?: string };

@Injectable()
export class OrdersRepository {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(OrderMessage)
    private readonly messages: Repository<OrderMessage>,
    private readonly dataSource: DataSource,
  ) {}

  /** Satu pesanan; dengan userId, pesanan milik orang lain dianggap tidak ada. */
  findOne(id: string, scope: Scope = {}) {
    return this.orders.findOne({
      where: { id, ...(scope.userId ? { userId: scope.userId } : {}) },
      relations: { service: true, user: true, invoice: true },
    });
  }

  /** Pesanan baru beserta tagihannya, dalam satu transaksi. */
  /** Pesanan user yang tagihannya belum dibayar (pesanan batal tidak dihitung). */
  findUnpaid(userId: string, serviceId?: number) {
    const query = this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoin('order.invoice', 'invoice', 'invoice.status = :unpaid', {
        unpaid: InvoiceStatus.Unpaid,
      })
      .where('order.userId = :userId', { userId })
      .andWhere('order.status <> :cancelled', {
        cancelled: OrderStatus.Cancelled,
      })
      .orderBy('order.createdAt', 'ASC');
    if (serviceId !== undefined)
      query.andWhere('order.serviceId = :serviceId', { serviceId });
    return query.getMany();
  }

  async create(data: {
    userId: string;
    serviceId: number;
    notes: string | null;
    amount: number;
    installment: boolean;
  }) {
    // kode acak bisa bentrok (sangat jarang): coba lagi dengan kode baru
    for (let attempt = 0; ; attempt++) {
      try {
        const id = await this.dataSource.transaction(async (manager) => {
          const order = await manager.getRepository(Order).save(
            manager.getRepository(Order).create({
              userId: data.userId,
              serviceId: data.serviceId,
              notes: data.notes,
              code: randomCode('MV'),
              status: OrderStatus.Pending,
            }),
          );
          await manager.getRepository(Invoice).save(
            manager.getRepository(Invoice).create({
              orderId: order.id,
              code: randomCode('INV'),
              amount: data.amount,
              installment: data.installment,
              status: InvoiceStatus.Unpaid,
            }),
          );
          return order.id;
        });
        return (await this.findOne(id))!;
      } catch (error) {
        if (!isDuplicateEntry(error) || attempt >= 4) throw error;
      }
    }
  }

  findPage(options: {
    page: number;
    limit: number;
    status?: OrderStatus;
    search?: string;
    userId?: string;
    sortBy?: OrderSortField;
    order?: SortOrder;
  }) {
    const direction = sqlDirection(options.order ?? 'desc');
    const query = this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user')
      .leftJoinAndSelect('order.invoice', 'invoice')
      // status diurutkan sesuai alur, bukan abjad
      .addSelect(
        "CASE order.status WHEN 'pending' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'completed' THEN 2 ELSE 3 END",
        'status_rank',
      )
      .offset((options.page - 1) * options.limit)
      .limit(options.limit);

    switch (options.sortBy) {
      case 'service':
        query.orderBy('service.name', direction);
        break;
      case 'customer':
        query.orderBy('user.name', direction);
        break;
      case 'amount':
        query.orderBy('invoice.amount', direction);
        break;
      case 'status':
        query.orderBy('status_rank', direction);
        break;
      case 'createdAt':
        query.orderBy('order.createdAt', direction);
        break;
      default:
        query.orderBy('order.createdAt', 'DESC');
    }
    // penentu urutan yang stabil saat nilai kolom sama
    query.addOrderBy('order.createdAt', 'DESC').addOrderBy('order.id', 'ASC');

    if (options.userId)
      query.andWhere('order.userId = :userId', { userId: options.userId });
    if (options.status)
      query.andWhere('order.status = :status', { status: options.status });
    if (options.search) {
      query.andWhere(
        '(order.code LIKE :search OR service.name LIKE :search OR user.name LIKE :search)',
        { search: `%${options.search.replace(/[\\%_]/g, '\\$&')}%` },
      );
    }
    return query.getManyAndCount();
  }

  /**
   * Ubah status pesanan. Pesanan dibatalkan: tagihan yang belum dibayar ikut dibatalkan;
   * dibuka lagi: tagihan yang dibatalkan kembali menjadi belum bayar.
   */
  updateStatus(id: string, status: OrderStatus) {
    return this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(Order)
        .update({ id }, { status });
      if (!result.affected) return false;
      const invoices = manager.getRepository(Invoice);
      if (status === OrderStatus.Cancelled) {
        await invoices.update(
          { orderId: id, status: InvoiceStatus.Unpaid },
          { status: InvoiceStatus.Void },
        );
      } else {
        await invoices.update(
          { orderId: id, status: InvoiceStatus.Void },
          { status: InvoiceStatus.Unpaid },
        );
      }
      return true;
    });
  }

  listMessages(orderId: string) {
    return this.messages.find({
      where: { orderId },
      relations: { sender: { role: true }, attachments: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  }

  async addMessage(data: { orderId: string; senderId: string; body: string }) {
    const { id } = await this.messages.save(this.messages.create(data));
    return this.messages.findOneOrFail({
      where: { id },
      relations: { sender: { role: true }, attachments: true },
    });
  }

  /** Langkah kerja (tugas) satu pesanan, urut dibuat; untuk progres yang dilihat user. */
  tasksFor(orderId: string) {
    return this.dataSource.getRepository(Task).find({
      where: { orderId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  }
}
