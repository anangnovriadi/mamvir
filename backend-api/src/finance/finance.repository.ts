import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { receivedParts, WORK_STARTED } from '../invoices/invoice-payments.js';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { FinanceEntryType } from './finance-entry.enums.js';
import { FinanceEntry } from './finance-entry.entity.js';
import type { MonthRange } from './finance-month.js';

/** Bulan dihitung dalam WIB (UTC+7). */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const likePattern = (search: string) =>
  `%${search.replace(/[\\%_]/g, '\\$&')}%`;

/** Omset dibaca dari pembayaran tagihan (per waktu diterima, WIB); catatan manual dari finance_entries. */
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

  /**
   * Uang masuk dari tagihan dalam rentang waktu, per tahap: pembayaran tunggal, Pembayaran
   * Awal, atau Pembayaran Akhir, masing-masing pada waktu diterimanya.
   */
  async payments(range: { startAt: Date; endAt: Date }, search?: string) {
    const query = this.invoices
      .createQueryBuilder('invoice')
      .innerJoinAndSelect('invoice.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('order.user', 'user')
      .where(
        new Brackets((qb) =>
          qb
            .where(
              'invoice.status = :paid AND invoice.paidAt >= :start AND invoice.paidAt < :end',
            )
            .orWhere(
              'invoice.status IN (:...started) AND invoice.initialPaidAt >= :start AND invoice.initialPaidAt < :end',
            ),
        ),
      )
      .setParameters({
        paid: InvoiceStatus.Paid,
        started: WORK_STARTED,
        start: range.startAt,
        end: range.endAt,
      });
    if (search) {
      query.andWhere(
        '(order.code LIKE :search OR service.name LIKE :search OR user.name LIKE :search)',
        { search: likePattern(search) },
      );
    }
    const invoices = await query.getMany();
    return invoices.flatMap((invoice) => {
      const parts = receivedParts(invoice);
      return parts
        .map((part, index) => ({
          invoice,
          stage: part.stage,
          amount: part.amount,
          // potongan gateway dicatat di pembayaran terakhir
          fee: index === parts.length - 1 ? invoice.gatewayFee : 0,
          at: part.at,
        }))
        .filter((part) => part.at >= range.startAt && part.at < range.endAt);
    });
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
    const parts = await this.payments(range);
    return {
      amount: parts.reduce((sum, part) => sum + part.amount, 0),
      fee: parts.reduce((sum, part) => sum + part.fee, 0),
      feeCount: parts.filter((part) => part.fee > 0).length,
      count: parts.length,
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
    const totals = new Map<string, { amount: number; fee: number }>();
    for (const part of await this.payments(range)) {
      const month = new Date(part.at.getTime() + WIB_OFFSET_MS)
        .toISOString()
        .slice(0, 7);
      const total = totals.get(month) ?? { amount: 0, fee: 0 };
      totals.set(month, {
        amount: total.amount + part.amount,
        fee: total.fee + part.fee,
      });
    }
    return totals;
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
