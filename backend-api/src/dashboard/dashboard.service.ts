import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  amountDue,
  nextStage,
  receivedParts,
  WORK_STARTED,
} from '../invoices/invoice-payments.js';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { OrderResponseDto } from '../orders/dto/order-response.dto.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { Review } from '../reviews/review.entity.js';
import { RoleName } from '../roles/role-name.enum.js';
import { User } from '../users/user.entity.js';

const MONTHS = 12;

/** Angka ringkas untuk halaman Dashboard, berbeda untuk admin dan mahasiswa. */
@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Invoice) private readonly invoices: Repository<Invoice>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  /** Pesanan selesai yang belum diulas, terbaru dulu. */
  private unreviewedOrders(userId: string) {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.service', 'service')
      .leftJoin(Review, 'review', 'review.orderId = order.id')
      .where('order.userId = :userId', { userId })
      .andWhere('order.status = :completed', {
        completed: OrderStatus.Completed,
      })
      .andWhere('review.id IS NULL')
      .orderBy('order.updatedAt', 'DESC')
      .take(3)
      .getMany();
  }

  get(user: User) {
    return user.role.name === RoleName.Admin
      ? this.forAdmin()
      : this.forStudent(user.id);
  }

  private recentOrders(userId?: string) {
    return this.orders.find({
      where: userId ? { userId } : {},
      relations: { service: true, user: true, invoice: true },
      order: { createdAt: 'DESC', id: 'ASC' },
      take: 4,
    });
  }

  /** Jumlah pesanan per status (untuk semua atau satu mahasiswa). */
  private async orderCounts(userId?: string) {
    const query = this.orders
      .createQueryBuilder('order')
      .select('order.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('order.status');
    if (userId) query.where('order.userId = :userId', { userId });
    const rows = await query.getRawMany<{
      status: OrderStatus;
      count: string;
    }>();
    const count = (status: OrderStatus) =>
      Number(rows.find((row) => row.status === status)?.count ?? 0);
    return {
      pending: count(OrderStatus.Pending),
      inProgress: count(OrderStatus.InProgress),
      completed: count(OrderStatus.Completed),
    };
  }

  /**
   * Uang yang sudah masuk (lunas penuh dan Pembayaran Awal) serta yang belum
   * (tagihan belum bayar dan sisa Pembayaran Akhir), untuk semua atau satu user.
   */
  private async invoiceTotals(userId?: string) {
    const query = this.invoices
      .createQueryBuilder('invoice')
      .innerJoin('invoice.order', 'order')
      .select(
        `COALESCE(SUM(CASE invoice.status WHEN :paid THEN invoice.amount WHEN :partial THEN invoice.initialAmount ELSE 0 END), 0)`,
        'received',
      )
      .addSelect(
        'COALESCE(SUM(CASE WHEN invoice.status = :paid THEN 1 ELSE 0 END), 0)',
        'paidCount',
      )
      .addSelect(
        `COALESCE(SUM(CASE invoice.status WHEN :unpaid THEN invoice.amount WHEN :partial THEN invoice.amount - invoice.initialAmount ELSE 0 END), 0)`,
        'outstanding',
      )
      .addSelect(
        'COALESCE(SUM(CASE WHEN invoice.status IN (:unpaid, :partial) THEN 1 ELSE 0 END), 0)',
        'outstandingCount',
      )
      .setParameters({
        paid: InvoiceStatus.Paid,
        partial: InvoiceStatus.Partial,
        unpaid: InvoiceStatus.Unpaid,
      });
    if (userId) query.where('order.userId = :userId', { userId });
    const row = await query.getRawOne<Record<string, string>>();
    return {
      received: Number(row?.received ?? 0),
      paidCount: Number(row?.paidCount ?? 0),
      outstanding: Number(row?.outstanding ?? 0),
      outstandingCount: Number(row?.outstandingCount ?? 0),
    };
  }

  /** Uang masuk per bulan (per tahap pembayaran), 12 bulan terakhir; bulan kosong bernilai 0. */
  private async monthlyRevenue() {
    const now = new Date();
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1), 1),
    );
    const rows = await this.invoices
      .createQueryBuilder('invoice')
      .where('invoice.status = :paid AND invoice.paidAt >= :start')
      .orWhere(
        'invoice.status IN (:...started) AND invoice.initialPaidAt >= :start',
      )
      .setParameters({
        paid: InvoiceStatus.Paid,
        started: WORK_STARTED,
        start,
      })
      .getMany();
    const totals = new Map<string, number>();
    for (const part of rows.flatMap((invoice) => receivedParts(invoice))) {
      if (part.at < start) continue;
      const month = part.at.toISOString().slice(0, 7);
      totals.set(month, (totals.get(month) ?? 0) + part.amount);
    }

    return Array.from({ length: MONTHS }, (_, i) => {
      const date = new Date(
        Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1),
      );
      const month = date.toISOString().slice(0, 7);
      return { month, amount: totals.get(month) ?? 0 };
    });
  }

  private async forAdmin() {
    const [orders, invoices, students, monthlyRevenue, recent] =
      await Promise.all([
        this.orderCounts(),
        this.invoiceTotals(),
        this.users.count({ where: { role: { name: RoleName.User } } }),
        this.monthlyRevenue(),
        this.recentOrders(),
      ]);
    return {
      role: RoleName.Admin,
      stats: {
        revenue: invoices.received,
        paidCount: invoices.paidCount,
        activeOrders: orders.pending + orders.inProgress,
        pendingOrders: orders.pending,
        students,
        unpaidAmount: invoices.outstanding,
        unpaidCount: invoices.outstandingCount,
      },
      monthlyRevenue,
      recentOrders: recent.map((order) => OrderResponseDto.from(order)),
    };
  }

  /**
   * Tagihan yang bisa dibayar sekarang, terlama dulu: belum bayar, atau Pembayaran Akhir
   * yang sudah terbuka karena hasil pengerjaan dikirim.
   */
  private async unpaidInvoices(userId: string) {
    const rows = await this.invoices.find({
      where: {
        status: In([InvoiceStatus.Unpaid, InvoiceStatus.Partial]),
        order: { userId },
      },
      relations: { order: { service: true } },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return rows
      .filter(
        (invoice) =>
          invoice.status === InvoiceStatus.Unpaid || invoice.order.deliveredAt,
      )
      .slice(0, 5);
  }

  private async forStudent(userId: string) {
    const [orders, invoices, recent, unpaid, unreviewed] = await Promise.all([
      this.orderCounts(userId),
      this.invoiceTotals(userId),
      this.recentOrders(userId),
      this.unpaidInvoices(userId),
      this.unreviewedOrders(userId),
    ]);
    return {
      role: RoleName.User,
      stats: {
        pending: orders.pending,
        inProgress: orders.inProgress,
        completed: orders.completed,
        unpaidAmount: invoices.outstanding,
        unpaidCount: invoices.outstandingCount,
      },
      recentOrders: recent.map((order) => OrderResponseDto.from(order)),
      pendingReviews: unreviewed.map((order) => ({
        orderId: order.id,
        code: order.code,
        serviceName: order.service.name,
      })),
      unpaidInvoices: unpaid.map((invoice) => ({
        id: invoice.id,
        code: invoice.code,
        amount: invoice.amount,
        /** Nominal dan tahap yang dibayar sekarang. */
        amountDue: amountDue(invoice),
        stage: nextStage(invoice),
        createdAt: invoice.createdAt.toISOString(),
        order: {
          id: invoice.order.id,
          code: invoice.order.code,
          serviceName: invoice.order.service.name,
        },
      })),
    };
  }
}
