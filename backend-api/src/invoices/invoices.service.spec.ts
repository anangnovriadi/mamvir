import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '@nestjs/testing';
import { OrderStatus } from '../orders/order-status.enum.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import type { Invoice } from './invoice.entity.js';
import { InvoicesRepository } from './invoices.repository.js';
import { InvoicesService } from './invoices.service.js';
import { ReceiptService } from './receipt.service.js';

const TUTORING = { name: 'Bimbingan 1-on-1', category: 'tutoring' };
const EDITORIAL = { name: 'Proofreading', category: 'editorial' };

const invoice = (status = InvoiceStatus.Unpaid, service = TUTORING) =>
  ({
    id: 'i-1',
    orderId: 'o-1',
    code: 'INV-ABC234',
    amount: 100000,
    status,
    paidAt:
      status === InvoiceStatus.Paid ? new Date('2026-01-02T00:00:00Z') : null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    order: {
      id: 'o-1',
      code: 'MV-ABC234',
      status: 'pending',
      service,
      userId: 'u-1',
      user: { id: 'u-1', name: 'Rina', email: 'rina@mail.com' },
    },
  }) as unknown as Invoice;

const notifications = {
  notify: vi.fn(),
  notifyAdmins: vi.fn(),
  notifyDiscussion: vi.fn(),
};

const receipts = { generate: vi.fn().mockResolvedValue(Buffer.from('%PDF')) };

describe('InvoicesService', () => {
  let service: InvoicesService;
  const repo = {
    findOne: vi.fn(),
    update: vi.fn(),
    findPage: vi.fn(),
    summary: vi.fn(),
    ensureInitialTask: vi.fn(),
    moveOrder: vi.fn(),
    startDeliverableCountdown: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        InvoicesService,
        { provide: NotificationsService, useValue: notifications },
        { provide: InvoicesRepository, useValue: repo },
        { provide: ReceiptService, useValue: receipts },
      ],
    }).compile();
    service = moduleRef.get(InvoicesService);
  });

  it('pembayaran Midtrans menandai lunas beserta metode dan potongannya', async () => {
    repo.findOne.mockResolvedValue(invoice());
    repo.update.mockResolvedValue(true);

    await expect(
      service.markPaid('i-1', {
        stage: 'full',
        amount: 100000,
        paymentMethod: 'BC',
        gatewayFee: 4000,
      }),
    ).resolves.toBe(true);

    expect(repo.update).toHaveBeenCalledWith('i-1', {
      status: InvoiceStatus.Paid,
      paidAt: expect.any(Date),
      paymentMethod: 'BC',
      gatewayFee: 4000,
    });
    // Tutoring dikerjakan lewat sesi, tanpa tugas otomatis
    expect(repo.ensureInitialTask).not.toHaveBeenCalled();
    // lunas berarti pesanan tidak lagi menunggu konfirmasi
    expect(repo.moveOrder).toHaveBeenCalledWith(
      'o-1',
      [OrderStatus.Pending],
      OrderStatus.InProgress,
    );
    expect(notifications.notify).toHaveBeenCalledWith(
      ['u-1'],
      expect.objectContaining({ title: 'Pembayaran diterima' }),
    );
    expect(notifications.notifyAdmins).toHaveBeenCalled();
  });

  it('tagihan yang sudah lunas tidak diproses dua kali', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Paid));
    repo.update.mockResolvedValue(false);
    await expect(
      service.markPaid('i-1', {
        stage: 'full',
        amount: 100000,
        paymentMethod: 'BC',
        gatewayFee: 4000,
      }),
    ).resolves.toBe(false);
    expect(repo.ensureInitialTask).not.toHaveBeenCalled();
    expect(notifications.notify).not.toHaveBeenCalled();
  });

  it('layanan selain Tutoring yang dibayar penuh mendapat tugas otomatis', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Unpaid, EDITORIAL));
    repo.update.mockResolvedValue(true);
    await service.markPaid('i-1', {
      stage: 'full',
      amount: 100000,
      paymentMethod: 'qris',
      gatewayFee: 0,
    });
    expect(repo.ensureInitialTask).toHaveBeenCalledWith(
      'o-1',
      'Kerjakan Proofreading',
    );
  });

  it('Pembayaran Awal: tagihan jadi sebagian dibayar, pesanan mulai dikerjakan, tugas admin dibuat', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Unpaid, EDITORIAL));
    repo.update.mockResolvedValue(true);
    await service.markPaid('i-1', {
      stage: 'initial',
      amount: 50000,
      paymentMethod: 'qris',
      gatewayFee: 0,
    });
    expect(repo.update).toHaveBeenCalledWith('i-1', {
      status: InvoiceStatus.Partial,
      initialAmount: 50000,
      initialPaidAt: expect.any(Date),
      paymentMethod: 'qris',
      gatewayFee: 0,
    });
    expect(repo.ensureInitialTask).toHaveBeenCalledWith(
      'o-1',
      'Kerjakan Proofreading',
    );
    expect(repo.moveOrder).toHaveBeenCalledWith(
      'o-1',
      [OrderStatus.Pending],
      OrderStatus.InProgress,
    );
    expect(notifications.notify).toHaveBeenCalledWith(
      ['u-1'],
      expect.objectContaining({ title: 'Pembayaran Awal diterima' }),
    );
  });

  it('Pembayaran Akhir: lunas, pesanan selesai, file hasil terbuka', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Partial));
    repo.update.mockResolvedValue(true);
    await service.markPaid('i-1', {
      stage: 'final',
      amount: 50000,
      paymentMethod: 'bca_va',
      gatewayFee: 0,
    });
    expect(repo.update).toHaveBeenCalledWith(
      'i-1',
      expect.objectContaining({ status: InvoiceStatus.Paid }),
      InvoiceStatus.Partial,
    );
    expect(repo.moveOrder).toHaveBeenCalledWith(
      'o-1',
      [OrderStatus.Pending, OrderStatus.InProgress],
      OrderStatus.Completed,
    );
    // file hasil yang terbuka mulai dihitung masa simpannya
    expect(repo.startDeliverableCountdown).toHaveBeenCalledWith(
      'o-1',
      expect.any(Date),
    );
    expect(repo.ensureInitialTask).not.toHaveBeenCalled();
    expect(notifications.notify).toHaveBeenCalledWith(
      ['u-1'],
      expect.objectContaining({ title: 'Pembayaran Akhir diterima' }),
    );
  });

  it('admin mengubah nominal tagihan yang belum dibayar', async () => {
    repo.findOne.mockResolvedValue(invoice());
    repo.update.mockResolvedValue(true);
    await service.update('i-1', { amount: 150000 });
    expect(repo.update).toHaveBeenCalledWith('i-1', { amount: 150000 });
  });

  it('nominal tagihan lunas tidak bisa diubah', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Paid));
    await expect(
      service.update('i-1', { amount: 5000 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('tagihan pesanan yang dibatalkan tidak bisa diubah', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Void));
    await expect(service.update('i-1', { amount: 5000 })).rejects.toThrow(
      'tidak bisa diubah',
    );
  });

  it('404 untuk tagihan yang tidak ada', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.update('x', { amount: 1 })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  describe('kwitansi', () => {
    const owner = { id: 'u-1', role: { name: 'user' } } as never;
    const other = { id: 'u-2', role: { name: 'user' } } as never;

    it('pemilik mengunduh kwitansi tagihan yang sudah dibayar', async () => {
      repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Partial));
      await expect(service.receipt(owner, 'i-1')).resolves.toMatchObject({
        fileName: 'Kwitansi INV-ABC234.pdf',
      });
      expect(receipts.generate).toHaveBeenCalled();
    });

    it('user lain tidak bisa mengunduh kwitansi', async () => {
      repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Paid));
      await expect(service.receipt(other, 'i-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('belum ada pembayaran: kwitansi belum tersedia', async () => {
      repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Unpaid));
      await expect(service.receipt(owner, 'i-1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(receipts.generate).not.toHaveBeenCalled();
    });
  });
});
