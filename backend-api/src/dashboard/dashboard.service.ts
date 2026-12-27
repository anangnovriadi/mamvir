import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { OrderResponseDto } from '../orders/dto/order-response.dto.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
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

  /** Total dan jumlah tagihan per status (untuk semua atau satu mahasiswa). */
  private async invoiceTotals(userId?: string) {
    const query = this.invoices
      .createQueryBuilder('invoice')
      .innerJoin('invoice.order', 'order')
      .select('invoice.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(invoice.amount), 0)', 'amount')
      .groupBy('invoice.status');
    if (userId) query.where('order.userId = :userId', { userId });
    const rows = await query.getRawMany<{
      status: InvoiceStatus;
      count: string;
      amount: string;
    }>();
    const pick = (status: InvoiceStatus) => {
      const row = rows.find((r) => r.status === status);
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

  /** Pendapatan lunas per bulan, 12 bulan terakhir (bulan tanpa pemasukan bernilai 0). */
  private async monthlyRevenue() {
    const now = new Date();
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1), 1),
    );
    const rows = await this.invoices
      .createQueryBuilder('invoice')
      .select("DATE_FORMAT(invoice.paidAt, '%Y-%m')", 'month')
      .addSelect('SUM(invoice.amount)', 'amount')
      .where('invoice.status = :paid', { paid: InvoiceStatus.Paid })
      .andWhere('invoice.paidAt >= :start', { start })
      .groupBy('month')
      .getRawMany<{ month: string; amount: string }>();

    return Array.from({ length: MONTHS }, (_, i) => {
      const date = new Date(
        Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1),
      );
      const month = date.toISOString().slice(0, 7);
      return {
        month,
        amount: Number(rows.find((row) => row.month === month)?.amount ?? 0),
      };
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
        revenue: invoices.paid.amount,
        paidCount: invoices.paid.count,
        activeOrders: orders.pending + orders.inProgress,
        pendingOrders: orders.pending,
        students,
        unpaidAmount: invoices.unpaid.amount,
        unpaidCount: invoices.unpaid.count,
      },
      monthlyRevenue,
      recentOrders: recent.map((order) => OrderResponseDto.from(order)),
    };
  }

  private async forStudent(userId: string) {
    const [orders, invoices, recent] = await Promise.all([
      this.orderCounts(userId),
      this.invoiceTotals(userId),
      this.recentOrders(userId),
    ]);
    return {
      role: RoleName.User,
      stats: {
        pending: orders.pending,
        inProgress: orders.inProgress,
        completed: orders.completed,
        unpaidAmount: invoices.unpaid.amount,
        unpaidCount: invoices.unpaid.count,
      },
      recentOrders: recent.map((order) => OrderResponseDto.from(order)),
    };
  }
}
