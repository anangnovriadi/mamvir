import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { FinanceEntryType } from './finance-entry.enums.js';
import { FinanceEntry } from './finance-entry.entity.js';
import type { MonthRange } from './finance-month.js';

const likePattern = (search: string) =>
  `%${search.replace(/[\\%_]/g, '\\$&')}%`;

/** Omset dibaca dari tagihan lunas (per paid_at WIB); catatan manual dari finance_entries. */
@Injectable()
export class FinanceRepository {
  constructor(
    @InjectRepository(FinanceEntry)
    private readonly entries: Repository<FinanceEntry>,
    @InjectRepository(Invoice) private readonly invoices: Repository<Invoice>,
  ) {}

  findEntry(id: string) {
    return this.entries.findOneBy({ id });
  }

  async createEntry(data: Partial<FinanceEntry>) {
    const { id } = await this.entries.save(this.entries.create(data));
    return (await this.findEntry(id))!;
  }

  async updateEntry(id: string, changes: Partial<FinanceEntry>) {
    await this.entries.update({ id }, changes);
    return this.findEntry(id);
  }

  async deleteEntry(id: string) {
    const result = await this.entries.delete({ id });
    return Boolean(result.affected);
  }

  paidInvoices(range: MonthRange, search?: string) {
    const query = this.invoices
      .createQueryBuilder('invoice')
      .innerJoinAndSelect('invoice.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user')
      .where('invoice.status = :paid', { paid: InvoiceStatus.Paid })
      .andWhere('invoice.paidAt >= :start AND invoice.paidAt < :end', {
        start: range.startAt,
        end: range.endAt,
      });
    if (search) {
      query.andWhere(
        '(order.code LIKE :search OR service.name LIKE :search OR user.name LIKE :search)',
        { search: likePattern(search) },
      );
    }
    return query.getMany();
  }

  entriesInMonth(range: MonthRange, type?: FinanceEntryType, search?: string) {
    const query = this.entries
      .createQueryBuilder('entry')
      .where('entry.occurredOn >= :start AND entry.occurredOn < :end', {
        start: range.startDate,
        end: range.endDate,
      });
    if (type) query.andWhere('entry.type = :type', { type });
    if (search) {
      query.andWhere(
        '(entry.description LIKE :search OR entry.notes LIKE :search)',
        { search: likePattern(search) },
      );
    }
    return query.getMany();
  }

  async revenueTotal(range: MonthRange) {
    const row = await this.invoices
      .createQueryBuilder('invoice')
      .select('COALESCE(SUM(invoice.amount), 0)', 'amount')
      .addSelect('COALESCE(SUM(invoice.gatewayFee), 0)', 'fee')
      .addSelect(
        'SUM(CASE WHEN invoice.gatewayFee > 0 THEN 1 ELSE 0 END)',
        'feeCount',
      )
      .addSelect('COUNT(*)', 'count')
      .where('invoice.status = :paid', { paid: InvoiceStatus.Paid })
      .andWhere('invoice.paidAt >= :start AND invoice.paidAt < :end', {
        start: range.startAt,
        end: range.endAt,
      })
      .getRawOne<{
        amount: string;
        fee: string;
        feeCount: string | null;
        count: string;
      }>();
    return {
      amount: Number(row?.amount ?? 0),
      fee: Number(row?.fee ?? 0),
      feeCount: Number(row?.feeCount ?? 0),
      count: Number(row?.count ?? 0),
    };
  }

  /** Total catatan manual per jenis dan kategori dalam satu bulan. */
  async entryTotals(range: MonthRange) {
    const rows = await this.entries
      .createQueryBuilder('entry')
      .select('entry.type', 'type')
      .addSelect('entry.category', 'category')
      .addSelect('SUM(entry.amount)', 'amount')
      .addSelect('COUNT(*)', 'count')
      .where('entry.occurredOn >= :start AND entry.occurredOn < :end', {
        start: range.startDate,
        end: range.endDate,
      })
      .groupBy('entry.type')
      .addGroupBy('entry.category')
      .getRawMany<{
        type: FinanceEntryType;
        category: string;
        amount: string;
        count: string;
      }>();
    return rows.map((row) => ({
      type: row.type,
      category: row.category,
      amount: Number(row.amount),
      count: Number(row.count),
    }));
  }

  /** Omset dan potongan gateway per bulan WIB (YYYY-MM) sejak awal rentang. */
  async monthlyRevenue(range: { startAt: Date; endAt: Date }) {
    const rows = await this.invoices
      .createQueryBuilder('invoice')
      .select(
        "DATE_FORMAT(DATE_ADD(invoice.paidAt, INTERVAL 7 HOUR), '%Y-%m')",
        'month',
      )
      .addSelect('SUM(invoice.amount)', 'amount')
      .addSelect('SUM(invoice.gatewayFee)', 'fee')
      .where('invoice.status = :paid', { paid: InvoiceStatus.Paid })
      .andWhere('invoice.paidAt >= :start AND invoice.paidAt < :end', {
        start: range.startAt,
        end: range.endAt,
      })
      .groupBy('month')
      .getRawMany<{ month: string; amount: string; fee: string }>();
    return new Map(
      rows.map((row) => [
        row.month,
        { amount: Number(row.amount), fee: Number(row.fee) },
      ]),
    );
  }

  /** Catatan manual per bulan dan jenis. */
  async monthlyEntries(range: { startDate: string; endDate: string }) {
    const rows = await this.entries
      .createQueryBuilder('entry')
      .select("DATE_FORMAT(entry.occurredOn, '%Y-%m')", 'month')
      .addSelect('entry.type', 'type')
      .addSelect('SUM(entry.amount)', 'amount')
      .where('entry.occurredOn >= :start AND entry.occurredOn < :end', {
        start: range.startDate,
        end: range.endDate,
      })
      .groupBy('month')
      .addGroupBy('entry.type')
      .getRawMany<{ month: string; type: FinanceEntryType; amount: string }>();
    return rows.map((row) => ({
      month: row.month,
      type: row.type,
      amount: Number(row.amount),
    }));
  }
}
