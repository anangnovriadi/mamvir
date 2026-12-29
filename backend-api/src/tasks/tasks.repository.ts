import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { type SortOrder, sqlDirection } from '../database/sort.js';
import { WORK_STARTED } from '../invoices/invoice-payments.js';
import { Order } from '../orders/order.entity.js';
import type { TaskSortField } from './dto/list-tasks-query.dto.js';
import { TaskStatus } from './task-status.enum.js';
import { Task } from './task.entity.js';

/** Tugas hanya untuk pesanan yang tagihannya sudah dibayar (penuh atau Pembayaran Awal); selain itu dianggap tidak ada. */
@Injectable()
export class TasksRepository {
  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
  ) {}

  private baseQuery() {
    return this.tasks
      .createQueryBuilder('task')
      .innerJoinAndSelect('task.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user')
      .innerJoin(
        'order.invoice',
        'invoice',
        'invoice.status IN (:...started)',
        {
          started: WORK_STARTED,
        },
      );
  }

  findOne(id: string) {
    return this.baseQuery().where('task.id = :id', { id }).getOne();
  }

  findPage(options: {
    page: number;
    limit: number;
    status?: TaskStatus;
    search?: string;
    sortBy?: TaskSortField;
    order?: SortOrder;
  }) {
    const direction = sqlDirection(options.order ?? 'desc');
    const query = this.baseQuery()
      .addSelect(
        "CASE WHEN task.status = 'done' THEN 1 ELSE 0 END",
        'done_rank',
      )
      .addSelect(
        'CASE WHEN task.dueDate IS NULL THEN 1 ELSE 0 END',
        'no_due_rank',
      )
      .addSelect(
        "CASE task.status WHEN 'todo' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END",
        'status_rank',
      )
      .offset((options.page - 1) * options.limit)
      .limit(options.limit);

    switch (options.sortBy) {
      case 'title':
        query.orderBy('task.title', direction);
        break;
      case 'customer':
        query.orderBy('user.name', direction);
        break;
      case 'status':
        query.orderBy('status_rank', direction);
        break;
      case 'dueDate':
        // tanpa tenggat selalu di akhir, ke mana pun arahnya
        query
          .orderBy('no_due_rank', 'ASC')
          .addOrderBy('task.dueDate', direction);
        break;
      default:
        // yang belum selesai dulu, lalu tenggat terdekat (tanpa tenggat di akhir), lalu terbaru
        query
          .orderBy('done_rank', 'ASC')
          .addOrderBy('no_due_rank', 'ASC')
          .addOrderBy('task.dueDate', 'ASC');
    }
    query.addOrderBy('task.createdAt', 'DESC').addOrderBy('task.id', 'ASC');
    if (options.status)
      query.andWhere('task.status = :status', { status: options.status });
    if (options.search) {
      query.andWhere(
        '(task.title LIKE :search OR order.code LIKE :search OR service.name LIKE :search OR user.name LIKE :search)',
        { search: `%${options.search.replace(/[\\%_]/g, '\\$&')}%` },
      );
    }
    return query.getManyAndCount();
  }

  async summary() {
    const rows = await this.tasks
      .createQueryBuilder('task')
      .innerJoin('task.order', 'order')
      .innerJoin(
        'order.invoice',
        'invoice',
        'invoice.status IN (:...started)',
        {
          started: WORK_STARTED,
        },
      )
      .select('task.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('task.status')
      .getRawMany<{ status: TaskStatus; count: string }>();
    const count = (status: TaskStatus) =>
      Number(rows.find((row) => row.status === status)?.count ?? 0);
    return {
      todo: count(TaskStatus.Todo),
      inProgress: count(TaskStatus.InProgress),
      done: count(TaskStatus.Done),
    };
  }

  /** Pesanan yang sudah dibayar, belum selesai atau dibatalkan, untuk pilihan saat menambah tugas. */
  paidOrders() {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user')
      .innerJoin(
        'order.invoice',
        'invoice',
        'invoice.status IN (:...started)',
        {
          started: WORK_STARTED,
        },
      )
      .where('order.status NOT IN (:...closed)', {
        closed: ['completed', 'cancelled'],
      })
      .orderBy('order.createdAt', 'DESC')
      .getMany();
  }

  async isPaidOrder(orderId: string) {
    return (
      (await this.orders
        .createQueryBuilder('order')
        .innerJoin(
          'order.invoice',
          'invoice',
          'invoice.status IN (:...started)',
          {
            started: WORK_STARTED,
          },
        )
        .where('order.id = :orderId', { orderId })
        .getCount()) > 0
    );
  }

  async create(data: {
    orderId: string;
    title: string;
    dueDate: string | null;
  }) {
    const { id } = await this.tasks.save(
      this.tasks.create({ ...data, status: TaskStatus.Todo }),
    );
    return (await this.findOne(id))!;
  }

  async update(
    id: string,
    changes: Partial<
      Pick<Task, 'title' | 'status' | 'dueDate' | 'completedAt'>
    >,
  ) {
    const result = await this.tasks.update({ id }, changes);
    return (result.affected ?? 0) > 0;
  }

  async delete(id: string) {
    const result = await this.tasks.delete({ id });
    return (result.affected ?? 0) > 0;
  }
}
