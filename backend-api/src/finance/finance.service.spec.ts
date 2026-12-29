import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { User } from '../users/user.entity.js';
import { FinanceEntryType } from './finance-entry.enums.js';
import { monthRange, shiftMonth, wibDate } from './finance-month.js';
import { FinanceRepository } from './finance.repository.js';
import { FinanceService } from './finance.service.js';

const admin = { id: 'a-1' } as User;

describe('FinanceService', () => {
  let service: FinanceService;
  const repo = {
    revenueTotal: vi.fn(),
    entryTotals: vi.fn(),
    monthlyRevenue: vi.fn(),
    monthlyEntries: vi.fn(),
    payments: vi.fn(),
    entriesInMonth: vi.fn(),
    createEntry: vi.fn(),
    findEntry: vi.fn(),
    updateEntry: vi.fn(),
    deleteEntry: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FinanceService,
        { provide: FinanceRepository, useValue: repo },
      ],
    }).compile();
    service = moduleRef.get(FinanceService);
  });

  it('bulan dihitung dalam WIB', () => {
    const range = monthRange('2026-12');
    expect(range.startDate).toBe('2026-12-01');
    expect(range.endDate).toBe('2027-01-01');
    expect(range.startAt.toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(wibDate(new Date('2026-11-30T18:00:00Z'))).toBe('2026-12-01');
  });

  it('laba bersih = omset pesanan - pengeluaran', async () => {
    repo.revenueTotal
      .mockResolvedValueOnce({ amount: 500000, fee: 0, feeCount: 0, count: 3 })
      .mockResolvedValueOnce({ amount: 0, fee: 0, feeCount: 0, count: 0 });
    repo.entryTotals
      .mockResolvedValueOnce([
        {
          type: FinanceEntryType.Expense,
          category: 'server',
          amount: 150000,
          count: 1,
        },
        {
          type: FinanceEntryType.Expense,
          category: 'domain',
          amount: 200000,
          count: 1,
        },
      ])
      .mockResolvedValueOnce([]);
    repo.monthlyRevenue.mockResolvedValue(
      new Map([['2026-12', { amount: 500000, fee: 0 }]]),
    );
    repo.monthlyEntries.mockResolvedValue([]);

    const summary = await service.summary('2026-12');
    expect(summary).toMatchObject({
      income: 500000,
      expense: 350000,
      netProfit: 150000,
      margin: 30,
      expenseByCategory: [
        { category: 'domain', amount: 200000 },
        { category: 'server', amount: 150000 },
      ],
    });
    expect(summary.trend).toHaveLength(6);
    expect(summary.trend.at(-1)).toMatchObject({
      month: '2026-12',
      income: 500000,
    });
  });

  it('potongan payment gateway mengurangi laba dan masuk rincian pengeluaran', async () => {
    repo.revenueTotal
      .mockResolvedValueOnce({
        amount: 175000,
        fee: 5700,
        feeCount: 2,
        count: 2,
      })
      .mockResolvedValueOnce({ amount: 0, fee: 0, feeCount: 0, count: 0 });
    repo.entryTotals
      .mockResolvedValueOnce([
        {
          type: FinanceEntryType.Expense,
          category: 'domain',
          amount: 185000,
          count: 1,
        },
      ])
      .mockResolvedValueOnce([]);
    repo.monthlyRevenue.mockResolvedValue(
      new Map([['2026-12', { amount: 175000, fee: 5700 }]]),
    );
    repo.monthlyEntries.mockResolvedValue([]);

    const summary = await service.summary('2026-12');
    expect(summary.revenue).toEqual({
      amount: 175000,
      count: 2,
      gatewayFee: 5700,
      net: 169300,
    });
    expect(summary).toMatchObject({ expense: 190700, netProfit: -15700 });
    expect(summary.expenseByCategory).toEqual([
      { category: 'domain', amount: 185000, count: 1, automatic: false },
      { category: 'payment_gateway', amount: 5700, count: 2, automatic: true },
    ]);
    expect(summary.trend.at(-1)).toMatchObject({
      expense: 5700,
      netProfit: 169300,
    });
  });

  it('pemasukan tidak bisa dicatat manual', async () => {
    await expect(
      service.create(admin, {
        type: FinanceEntryType.Income,
        category: 'server',
        description: 'Server',
        amount: 1000,
        occurredOn: '2026-12-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.createEntry).not.toHaveBeenCalled();
  });

  it('daftar transaksi menggabungkan pesanan dan catatan manual, terbaru dulu', async () => {
    repo.payments.mockResolvedValue([
      {
        invoice: {
          id: 'i-1',
          order: {
            id: 'o-1',
            code: 'MV-ABC234',
            service: { name: 'Bimbingan' },
            user: { name: 'Rina' },
          },
        },
        stage: 'full',
        amount: 100000,
        fee: 5000,
        at: new Date('2026-12-10T03:00:00Z'),
      },
      {
        invoice: {
          id: 'i-2',
          order: {
            id: 'o-2',
            code: 'MV-XYZ789',
            service: { name: 'Proofreading' },
            user: { name: 'Alex' },
          },
        },
        stage: 'initial',
        amount: 50000,
        fee: 0,
        at: new Date('2026-12-05T03:00:00Z'),
      },
    ]);
    repo.entriesInMonth.mockResolvedValue([
      {
        id: 'e-1',
        type: FinanceEntryType.Expense,
        category: 'server',
        description: 'VPS',
        amount: 150000,
        occurredOn: '2026-12-15',
        notes: null,
        createdAt: new Date('2026-12-15T01:00:00Z'),
      },
    ]);
    const result = await service.transactions({
      month: '2026-12',
      page: 1,
      limit: 10,
    });
    expect(result.data.map((row) => row.id)).toEqual([
      'e-1',
      'i-1',
      'i-2-initial',
    ]);
    expect(result.data[1]).toMatchObject({
      source: 'order',
      date: '2026-12-10',
    });
    // pembayaran dua tahap tercatat per tahap
    expect(result.data[2]).toMatchObject({
      description: 'Proofreading (Pembayaran Awal)',
      amount: 50000,
    });
  });
});
