import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '@nestjs/testing';
import { InvoiceStatus } from './invoice-status.enum.js';
import type { Invoice } from './invoice.entity.js';
import { InvoicesRepository } from './invoices.repository.js';
import { InvoicesService } from './invoices.service.js';

const invoice = (status = InvoiceStatus.Unpaid) =>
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
      service: { name: 'Bimbingan 1-on-1' },
      user: { id: 'u-1', name: 'Rina', email: 'rina@mail.com' },
    },
  }) as unknown as Invoice;

const notifications = {
  notify: vi.fn(),
  notifyAdmins: vi.fn(),
  notifyDiscussion: vi.fn(),
};

describe('InvoicesService', () => {
  let service: InvoicesService;
  const repo = {
    findOne: vi.fn(),
    update: vi.fn(),
    findPage: vi.fn(),
    summary: vi.fn(),
    ensureInitialTask: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        InvoicesService,
        { provide: NotificationsService, useValue: notifications },
        { provide: InvoicesRepository, useValue: repo },
      ],
    }).compile();
    service = moduleRef.get(InvoicesService);
  });

  it('menandai lunas mengisi waktu bayar', async () => {
    repo.findOne
      .mockResolvedValueOnce(invoice())
      .mockResolvedValueOnce(invoice(InvoiceStatus.Paid));
    repo.update.mockResolvedValue(true);

    const result = await service.update('i-1', { status: InvoiceStatus.Paid });

    expect(repo.update).toHaveBeenCalledWith('i-1', {
      status: InvoiceStatus.Paid,
      paidAt: expect.any(Date),
      // konfirmasi manual oleh admin: tanpa potongan payment gateway
      paymentMethod: null,
      gatewayFee: 0,
    });
    expect(result).toMatchObject({
      status: 'paid',
      customer: { name: 'Rina' },
    });
  });

  it('kembali ke belum bayar mengosongkan waktu bayar', async () => {
    repo.findOne.mockResolvedValue(invoice(InvoiceStatus.Paid));
    repo.update.mockResolvedValue(true);
    await service.update('i-1', { status: InvoiceStatus.Unpaid });
    expect(repo.update).toHaveBeenCalledWith('i-1', {
      status: 'unpaid',
      paidAt: null,
      paymentMethod: null,
      gatewayFee: 0,
    });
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
    await expect(
      service.update('i-1', { status: InvoiceStatus.Paid }),
    ).rejects.toThrow('tidak bisa diubah');
  });

  it('404 untuk tagihan yang tidak ada', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.update('x', { amount: 1 })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
