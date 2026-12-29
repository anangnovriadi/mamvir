import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { ServiceCategory } from '../service-items/service-category.enum.js';
import type { ScheduleRange } from './dto/list-schedules-query.dto.js';
import { ScheduleMode, ScheduleStatus } from './schedule.enums.js';
import { Schedule } from './schedule.entity.js';

@Injectable()
export class SchedulesRepository {
  constructor(
    @InjectRepository(Schedule)
    private readonly schedules: Repository<Schedule>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
  ) {}

  private baseQuery() {
    return this.schedules
      .createQueryBuilder('schedule')
      .innerJoinAndSelect('schedule.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user');
  }

  findOne(id: string) {
    return this.baseQuery().where('schedule.id = :id', { id }).getOne();
  }

  findPage(options: {
    page: number;
    limit: number;
    range: ScheduleRange;
    search?: string;
  }) {
    const now = new Date();
    const query = this.baseQuery();
    if (options.range === 'upcoming') {
      // termasuk sesi yang sedang berlangsung (mulai sebelum sekarang, belum selesai)
      query
        .where('schedule.status = :scheduled', {
          scheduled: ScheduleStatus.Scheduled,
        })
        .andWhere(
          'DATE_ADD(schedule.startsAt, INTERVAL schedule.durationMinutes MINUTE) >= :now',
          {
            now,
          },
        )
        .orderBy('schedule.startsAt', 'ASC');
    } else if (options.range === 'past') {
      query
        .where(
          '(schedule.status <> :scheduled OR DATE_ADD(schedule.startsAt, INTERVAL schedule.durationMinutes MINUTE) < :now)',
          { scheduled: ScheduleStatus.Scheduled, now },
        )
        .orderBy('schedule.startsAt', 'DESC');
    } else {
      query.orderBy('schedule.startsAt', 'DESC');
    }
    if (options.search) {
      query.andWhere(
        '(schedule.title LIKE :search OR order.code LIKE :search OR service.name LIKE :search OR user.name LIKE :search)',
        { search: `%${options.search.replace(/[\\%_]/g, '\\$&')}%` },
      );
    }
    return query
      .addOrderBy('schedule.id', 'ASC')
      .offset((options.page - 1) * options.limit)
      .limit(options.limit)
      .getManyAndCount();
  }

  /** Semua sesi yang mulai dalam rentang waktu (untuk tampilan kalender). */
  findBetween(from: Date, to: Date) {
    return this.baseQuery()
      .where('schedule.startsAt >= :from AND schedule.startsAt < :to', {
        from,
        to,
      })
      .orderBy('schedule.startsAt', 'ASC')
      .addOrderBy('schedule.id', 'ASC')
      .take(1000)
      .getMany();
  }

  /** Jumlah sesi terjadwal hari ini, 7 hari ke depan (rentang waktu dari klien). */
  countBetween(from: Date, to: Date) {
    return this.schedules
      .createQueryBuilder('schedule')
      .where('schedule.status = :scheduled', {
        scheduled: ScheduleStatus.Scheduled,
      })
      .andWhere('schedule.startsAt >= :from AND schedule.startsAt < :to', {
        from,
        to,
      })
      .getCount();
  }

  /** Pesanan Tutoring user yang masih berjalan tapi belum punya sesi terjadwal. */
  unscheduledTutoring(userId: string) {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.service', 'service')
      .leftJoinAndSelect('order.invoice', 'invoice')
      .where('order.userId = :userId', { userId })
      .andWhere('service.category = :tutoring', {
        tutoring: ServiceCategory.Tutoring,
      })
      .andWhere('order.status NOT IN (:...closed)', {
        closed: [OrderStatus.Completed, OrderStatus.Cancelled],
      })
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM schedules s WHERE s.order_id = order.id AND s.status = :scheduled)',
        { scheduled: ScheduleStatus.Scheduled },
      )
      .orderBy('order.createdAt', 'DESC')
      .getMany();
  }

  /** Semua sesi di pesanan milik satu user, urut waktu. */
  forUser(userId: string) {
    return this.baseQuery()
      .where('order.userId = :userId', { userId })
      .orderBy('schedule.startsAt', 'ASC')
      .getMany();
  }

  forOrder(orderId: string) {
    return this.baseQuery()
      .where('schedule.orderId = :orderId', { orderId })
      .orderBy('schedule.startsAt', 'ASC')
      .getMany();
  }

  /** Pesanan lunas yang masih berjalan, untuk pilihan saat membuat jadwal. */
  paidOrders() {
    return (
      this.orders
        .createQueryBuilder('order')
        .innerJoinAndSelect('order.service', 'service')
        .innerJoinAndSelect('order.user', 'user')
        .innerJoin('order.invoice', 'invoice', 'invoice.status = :paid', {
          paid: InvoiceStatus.Paid,
        })
        .where('order.status NOT IN (:...closed)', {
          closed: [OrderStatus.Completed, OrderStatus.Cancelled],
        })
        // hanya Tutoring & Asistensi yang punya sesi
        .andWhere('service.category = :tutoring', {
          tutoring: ServiceCategory.Tutoring,
        })
        .orderBy('order.createdAt', 'DESC')
        .getMany()
    );
  }

  async isSchedulableOrder(orderId: string) {
    return (
      (await this.orders
        .createQueryBuilder('order')
        .innerJoin('order.invoice', 'invoice', 'invoice.status = :paid', {
          paid: InvoiceStatus.Paid,
        })
        .innerJoin('order.service', 'service')
        .where('order.id = :orderId', { orderId })
        .andWhere('order.status <> :cancelled', {
          cancelled: OrderStatus.Cancelled,
        })
        .andWhere('service.category = :tutoring', {
          tutoring: ServiceCategory.Tutoring,
        })
        .getCount()) > 0
    );
  }

  findOrderForUser(orderId: string, userId?: string) {
    return this.orders.findOneBy(
      userId ? { id: orderId, userId } : { id: orderId },
    );
  }

  /** Sesi online mendatang yang belum punya link (untuk dibuatkan link Meet). */
  upcomingWithoutLink() {
    return this.baseQuery()
      .where('schedule.status = :scheduled', {
        scheduled: ScheduleStatus.Scheduled,
      })
      .andWhere('schedule.mode = :online', { online: ScheduleMode.Online })
      .andWhere('schedule.location IS NULL')
      .andWhere('schedule.startsAt > :now', { now: new Date() })
      .orderBy('schedule.startsAt', 'ASC')
      .getMany();
  }

  async create(
    data: Omit<Schedule, 'id' | 'createdAt' | 'updatedAt' | 'order' | 'status'>,
  ) {
    const { id } = await this.schedules.save(
      this.schedules.create({ ...data, status: ScheduleStatus.Scheduled }),
    );
    return (await this.findOne(id))!;
  }

  async update(id: string, changes: Partial<Schedule>) {
    const result = await this.schedules.update({ id }, changes);
    return (result.affected ?? 0) > 0;
  }

  async delete(id: string) {
    const result = await this.schedules.delete({ id });
    return (result.affected ?? 0) > 0;
  }
}
