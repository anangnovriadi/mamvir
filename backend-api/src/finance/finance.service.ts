import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PaymentStage } from '../invoices/invoice-payments.js';
import type { User } from '../users/user.entity.js';
import {
  FinanceEntryResponseDto,
  type FinanceTransaction,
} from './dto/finance-entry-response.dto.js';
import {
  CreateFinanceEntryDto,
  UpdateFinanceEntryDto,
} from './dto/finance-entry-input.dto.js';
import {
  ListTransactionsQueryDto,
  type TransactionSortField,
} from './dto/finance-query.dto.js';
import {
  FINANCE_CATEGORIES,
  type FinanceCategory,
  FinanceEntryType,
} from './finance-entry.enums.js';
import { monthRange, shiftMonth, wibDate } from './finance-month.js';
import { FinanceRepository } from './finance.repository.js';

/** Kategori pengeluaran otomatis dari potongan payment gateway. */
const GATEWAY_CATEGORY = 'payment_gateway';

/** Banyak bulan di grafik tren. */
const TREND_MONTHS = 6;

function assertCategory(type: FinanceEntryType, category: FinanceCategory) {
  if (!(FINANCE_CATEGORIES[type] as readonly string[]).includes(category)) {
    throw new BadRequestException(
      'Kategori tidak sesuai dengan jenis transaksi',
    );
  }
}

/** Keterangan tahap di daftar transaksi Keuangan. */
const STAGE_SUFFIX: Record<PaymentStage, string> = {
  full: '',
  initial: ' (Pembayaran Awal)',
  final: ' (Pembayaran Akhir)',
};

@Injectable()
export class FinanceService {
  constructor(private readonly finance: FinanceRepository) {}

  async summary(month: string) {
    const range = monthRange(month);
    const previousRange = monthRange(shiftMonth(month, -1));
    const [revenue, totals, previousRevenue, previousTotals, trend] =
      await Promise.all([
        this.finance.revenueTotal(range),
        this.finance.entryTotals(range),
        this.finance.revenueTotal(previousRange),
        this.finance.entryTotals(previousRange),
        this.trend(month),
      ]);

    const sum = (rows: typeof totals, type: FinanceEntryType) =>
      rows
        .filter((row) => row.type === type)
        .reduce((total, row) => total + row.amount, 0);

    const otherIncome = sum(totals, FinanceEntryType.Income);
    // potongan payment gateway dihitung sebagai pengeluaran otomatis
    const expense = sum(totals, FinanceEntryType.Expense) + revenue.fee;
    const income = revenue.amount + otherIncome;
    const netProfit = income - expense;
    const previousIncome =
      previousRevenue.amount + sum(previousTotals, FinanceEntryType.Income);
    const previousExpense =
      sum(previousTotals, FinanceEntryType.Expense) + previousRevenue.fee;

    const expenseByCategory = totals
      .filter((row) => row.type === FinanceEntryType.Expense)
      .map(({ category, amount, count }) => ({
        category: category as FinanceCategory | typeof GATEWAY_CATEGORY,
        amount,
        count,
        automatic: false,
      }));
    if (revenue.fee > 0) {
      expenseByCategory.push({
        category: GATEWAY_CATEGORY,
        amount: revenue.fee,
        count: revenue.feeCount,
        automatic: true,
      });
    }

    return {
      month,
      revenue: {
        amount: revenue.amount,
        count: revenue.count,
        gatewayFee: revenue.fee,
        /** Dana yang benar-benar masuk setelah potongan gateway. */
        net: revenue.amount - revenue.fee,
      },
      otherIncome,
      income,
      expense,
      netProfit,
      /** Persentase laba terhadap pemasukan, null jika belum ada pemasukan. */
      margin: income > 0 ? Math.round((netProfit / income) * 1000) / 10 : null,
      previous: {
        income: previousIncome,
        expense: previousExpense,
        netProfit: previousIncome - previousExpense,
      },
      expenseByCategory: expenseByCategory.sort((a, b) => b.amount - a.amount),
      trend,
    };
  }

  /** Pemasukan, pengeluaran, dan laba enam bulan terakhir sampai bulan terpilih. */
  private async trend(month: string) {
    const first = monthRange(shiftMonth(month, -(TREND_MONTHS - 1)));
    const last = monthRange(month);
    const span = {
      startDate: first.startDate,
      endDate: last.endDate,
      startAt: first.startAt,
      endAt: last.endAt,
    };
    const [revenue, entries] = await Promise.all([
      this.finance.monthlyRevenue(span),
      this.finance.monthlyEntries(span),
    ]);
    return Array.from({ length: TREND_MONTHS }, (_, index) => {
      const key = shiftMonth(month, index - (TREND_MONTHS - 1));
      const pick = (type: FinanceEntryType) =>
        entries.find((row) => row.month === key && row.type === type)?.amount ??
        0;
      const orders = revenue.get(key) ?? { amount: 0, fee: 0 };
      const income = orders.amount + pick(FinanceEntryType.Income);
      const expense = pick(FinanceEntryType.Expense) + orders.fee;
      return { month: key, income, expense, netProfit: income - expense };
    });
  }

  /** Gabungan omset pesanan dan catatan manual dalam satu bulan, terbaru dulu. */
  async transactions({
    month,
    page,
    limit,
    type,
    search,
    sortBy,
    order,
  }: ListTransactionsQueryDto) {
    const range = monthRange(month);
    const [invoices, entries] = await Promise.all([
      type === 'expense' ? [] : this.finance.payments(range, search),
      type === 'order'
        ? []
        : this.finance.entriesInMonth(
            range,
            type === 'income'
              ? FinanceEntryType.Income
              : type === 'expense'
                ? FinanceEntryType.Expense
                : undefined,
            search,
          ),
    ]);

    const rows: FinanceTransaction[] = [
      ...invoices.map(({ invoice, stage, amount, fee, at }) => ({
        id: stage === 'full' ? invoice.id : `${invoice.id}-${stage}`,
        source: 'order' as const,
        type: FinanceEntryType.Income,
        category: 'order' as const,
        description: `${invoice.order.service.name}${STAGE_SUFFIX[stage]}`,
        amount,
        gatewayFee: fee,
        date: wibDate(at),
        notes: null,
        order: {
          id: invoice.order.id,
          code: invoice.order.code,
          customerName: invoice.order.user.name,
        },
        createdAt: at.toISOString(),
      })),
      ...entries.map((entry) => ({
        id: entry.id,
        source: 'manual' as const,
        type: entry.type,
        category: entry.category,
        description: entry.description,
        amount: entry.amount,
        gatewayFee: 0,
        date: entry.occurredOn,
        notes: entry.notes,
        order: null,
        createdAt: entry.createdAt.toISOString(),
      })),
    ];

    const sign = order === 'asc' ? 1 : -1;
    const compare: Record<
      TransactionSortField,
      (a: FinanceTransaction, b: FinanceTransaction) => number
    > = {
      description: (a, b) => a.description.localeCompare(b.description, 'id'),
      category: (a, b) => a.category.localeCompare(b.category),
      date: (a, b) => a.date.localeCompare(b.date),
      amount: (a, b) => a.amount - b.amount,
    };
    rows.sort(
      (a, b) =>
        (sortBy ? sign * compare[sortBy](a, b) : 0) ||
        b.date.localeCompare(a.date) ||
        b.createdAt.localeCompare(a.createdAt),
    );
    const total = rows.length;
    return {
      data: rows.slice((page - 1) * limit, page * limit),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(
    user: User,
    dto: CreateFinanceEntryDto,
  ): Promise<FinanceEntryResponseDto> {
    assertCategory(dto.type, dto.category);
    const entry = await this.finance.createEntry({
      type: dto.type,
      category: dto.category,
      description: dto.description,
      amount: dto.amount,
      occurredOn: dto.occurredOn,
      notes: dto.notes || null,
      createdById: user.id,
    });
    return FinanceEntryResponseDto.from(entry);
  }

  async update(id: string, dto: UpdateFinanceEntryDto) {
    const existing = await this.finance.findEntry(id);
    if (!existing) throw new NotFoundException('Transaksi tidak ditemukan');
    assertCategory(existing.type, dto.category ?? existing.category);
    const changes = Object.fromEntries(
      Object.entries({
        category: dto.category,
        description: dto.description,
        amount: dto.amount,
        occurredOn: dto.occurredOn,
        notes: dto.notes === undefined ? undefined : dto.notes || null,
      }).filter(([, value]) => value !== undefined),
    );
    const entry =
      Object.keys(changes).length > 0
        ? await this.finance.updateEntry(id, changes)
        : existing;
    return FinanceEntryResponseDto.from(entry!);
  }

  async remove(id: string) {
    if (!(await this.finance.deleteEntry(id))) {
      throw new NotFoundException('Transaksi tidak ditemukan');
    }
  }
}
