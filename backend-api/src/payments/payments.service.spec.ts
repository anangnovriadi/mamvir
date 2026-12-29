import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { NotificationsService } from '../notifications/notifications.service.js';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { InvoicesService } from '../invoices/invoices.service.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { MidtransClient } from './midtrans.client.js';
import {
  PaymentTransaction,
  TransactionStatus,
} from './payment-transaction.entity.js';
import { PaymentsService } from './payments.service.js';

const student = { id: 'u-1', role: { name: RoleName.User } } as User;
const other = { id: 'u-2', role: { name: RoleName.User } } as User;
const admin = { id: 'a-1', role: { name: RoleName.Admin } } as User;

const invoice = (
  status = InvoiceStatus.Unpaid,
  amount = 100000,
  extra: {
    installment?: boolean;
    initialAmount?: number;
    deliveredAt?: Date;
  } = {},
) => ({
  id: 'i-1',
  code: 'INV-ABC234',
  orderId: 'o-1',
  amount,
  status,
  installment: extra.installment ?? false,
  initialAmount: extra.initialAmount ?? 0,
  order: {
    id: 'o-1',
    deliveredAt: extra.deliveredAt ?? null,
    userId: 'u-1',
    service: { name: 'Bimbingan 1-on-1' },
    user: { name: 'Rina Putri', email: 'rina@mail.com' },
  },
});

const pending = {
  id: 't-1',
  invoiceId: 'i-1',
  merchantOrderId: 'INV-ABC234-X1',
  amount: 100000,
  status: TransactionStatus.Pending,
  stage: 'full',
  paymentUrl: 'https://midtrans/old',
};

describe('PaymentsService', () => {
  let service: PaymentsService;
  const transactions = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    save: vi.fn(),
    create: vi.fn((v) => v),
    update: vi.fn(),
    find: vi.fn(),
  };
  const invoices = {
    findOne: vi.fn(),
    findOneByOrFail: vi.fn(),
    update: vi.fn(),
  };
  const invoicesService = { markPaid: vi.fn() };
  const midtrans = {
    configured: true,
    adminUrl: 'https://app.mamvir.com',
    createTransaction: vi.fn(),
    status: vi.fn(),
    isValidNotification: vi.fn(),
  };

  const notifications = { notifyAdmins: vi.fn() };
  const orderUpdate = vi.fn();
  const invoiceUpdate = vi.fn();
  const dataSource = {
    transaction: (run: (manager: unknown) => unknown) =>
      run({
        getRepository: (entity: unknown) =>
          entity === Invoice
            ? { update: invoiceUpdate }
            : { update: orderUpdate },
      }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    midtrans.configured = true;
    transactions.find.mockResolvedValue([]);
    orderUpdate.mockResolvedValue({ affected: 1 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: getRepositoryToken(PaymentTransaction),
          useValue: transactions,
        },
        { provide: getRepositoryToken(Invoice), useValue: invoices },
        { provide: InvoicesService, useValue: invoicesService },
        { provide: MidtransClient, useValue: midtrans },
        { provide: NotificationsService, useValue: notifications },
        { provide: getDataSourceToken(), useValue: dataSource },
      ],
    }).compile();
    service = moduleRef.get(PaymentsService);
  });

  describe('checkout', () => {
    it('membuat halaman bayar Midtrans dan menyimpan transaksinya', async () => {
      invoices.findOne.mockResolvedValue(invoice());
      transactions.findOne.mockResolvedValue(null);
      midtrans.createTransaction.mockResolvedValue({
        token: 'tok-1',
        redirectUrl: 'https://midtrans/new',
      });

      await expect(service.checkout(student, 'i-1')).resolves.toEqual({
        paymentUrl: 'https://midtrans/new',
      });
      expect(midtrans.createTransaction).toHaveBeenCalledWith({
        orderId: expect.stringMatching(/^INV-ABC234-/) as string,
        amount: 100000,
        itemName: 'Bimbingan 1-on-1',
        customer: { name: 'Rina Putri', email: 'rina@mail.com' },
        finishUrl: 'https://app.mamvir.com/my-services/o-1',
        expiryMinutes: 60,
      });
      expect(transactions.save).toHaveBeenCalledWith(
        expect.objectContaining({ snapToken: 'tok-1', amount: 100000 }),
      );
    });

    it('dua tahap: Pembayaran Awal menagih 50%', async () => {
      invoices.findOne.mockResolvedValue(
        invoice(InvoiceStatus.Unpaid, 150000, { installment: true }),
      );
      transactions.findOne.mockResolvedValue(null);
      midtrans.createTransaction.mockResolvedValue({
        token: 't',
        redirectUrl: 'https://midtrans/dp',
      });
      await service.checkout(student, 'i-1');
      expect(midtrans.createTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 75000,
          itemName: 'Pembayaran Awal Bimbingan 1-on-1',
        }),
      );
      expect(transactions.save).toHaveBeenCalledWith(
        expect.objectContaining({ stage: 'initial', amount: 75000 }),
      );
    });

    it('Pembayaran Akhir belum bisa sebelum hasil dikirim', async () => {
      invoices.findOne.mockResolvedValue(
        invoice(InvoiceStatus.Partial, 150000, {
          installment: true,
          initialAmount: 75000,
        }),
      );
      await expect(service.checkout(student, 'i-1')).rejects.toThrow(
        'setelah hasil pengerjaan dikirim',
      );
      expect(midtrans.createTransaction).not.toHaveBeenCalled();
    });

    it('Pembayaran Akhir menagih sisanya setelah hasil dikirim', async () => {
      invoices.findOne.mockResolvedValue(
        invoice(InvoiceStatus.Partial, 150000, {
          installment: true,
          initialAmount: 75000,
          deliveredAt: new Date(),
        }),
      );
      transactions.findOne.mockResolvedValue(null);
      midtrans.createTransaction.mockResolvedValue({
        token: 't',
        redirectUrl: 'https://midtrans/akhir',
      });
      await service.checkout(student, 'i-1');
      expect(transactions.save).toHaveBeenCalledWith(
        expect.objectContaining({ stage: 'final', amount: 75000 }),
      );
    });

    it('memakai ulang halaman bayar yang masih berlaku', async () => {
      invoices.findOne.mockResolvedValue(invoice());
      transactions.findOne.mockResolvedValue(pending);
      await expect(service.checkout(student, 'i-1')).resolves.toEqual({
        paymentUrl: 'https://midtrans/old',
      });
      expect(midtrans.createTransaction).not.toHaveBeenCalled();
    });

    it('tagihan orang lain tidak terlihat', async () => {
      invoices.findOne.mockResolvedValue(invoice());
      await expect(service.checkout(other, 'i-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('admin tidak membayar tagihan user', async () => {
      invoices.findOne.mockResolvedValue(invoice());
      await expect(service.checkout(admin, 'i-1')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('tagihan lunas tidak bisa dibayar lagi', async () => {
      invoices.findOne.mockResolvedValue(invoice(InvoiceStatus.Paid));
      await expect(service.checkout(student, 'i-1')).rejects.toThrow(
        'sudah lunas',
      );
    });

    it('nominal nol belum bisa dibayar', async () => {
      invoices.findOne.mockResolvedValue(invoice(InvoiceStatus.Unpaid, 0));
      await expect(service.checkout(student, 'i-1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('menolak bila Midtrans belum diatur', async () => {
      midtrans.configured = false;
      invoices.findOne.mockResolvedValue(invoice());
      await expect(service.checkout(student, 'i-1')).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });

    it('Midtrans gagal: pesan ramah, transaksi tidak disimpan', async () => {
      invoices.findOne.mockResolvedValue(invoice());
      transactions.findOne.mockResolvedValue(null);
      midtrans.createTransaction.mockRejectedValue(new Error('timeout'));
      await expect(service.checkout(student, 'i-1')).rejects.toBeInstanceOf(
        BadGatewayException,
      );
      expect(transactions.save).not.toHaveBeenCalled();
    });
  });

  describe('notifikasi', () => {
    const payload = {
      order_id: 'INV-ABC234-X1',
      status_code: '200',
      gross_amount: '100000.00',
      signature_key: 'sig',
    };
    const paid = { state: 'paid', amount: 100000, method: 'bca_va' };

    it('signature salah ditolak', async () => {
      midtrans.isValidNotification.mockReturnValue(false);
      await expect(service.handleNotification(payload)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(transactions.findOneBy).not.toHaveBeenCalled();
    });

    it('berhasil: dipastikan lewat cek status, lalu tagihan lunas', async () => {
      midtrans.isValidNotification.mockReturnValue(true);
      transactions.findOneBy.mockResolvedValue(pending);
      midtrans.status.mockResolvedValue(paid);
      transactions.update.mockResolvedValue({ affected: 1 });
      invoicesService.markPaid.mockResolvedValue(true);

      await service.handleNotification(payload);

      expect(midtrans.status).toHaveBeenCalledWith('INV-ABC234-X1');
      expect(transactions.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 't-1' }),
        expect.objectContaining({
          status: TransactionStatus.Paid,
          paymentCode: 'bca_va',
        }),
      );
      expect(invoicesService.markPaid).toHaveBeenCalledWith('i-1', {
        stage: 'full',
        amount: 100000,
        paymentMethod: 'bca_va',
        gatewayFee: 0,
      });
    });

    it('notifikasi berulang tidak menandai lunas dua kali', async () => {
      midtrans.isValidNotification.mockReturnValue(true);
      transactions.findOneBy.mockResolvedValue(pending);
      midtrans.status.mockResolvedValue(paid);
      transactions.update.mockResolvedValue({ affected: 0 });
      await service.handleNotification(payload);
      expect(invoicesService.markPaid).not.toHaveBeenCalled();
    });

    it('nominal dari Midtrans berbeda: tidak ditandai lunas', async () => {
      midtrans.isValidNotification.mockReturnValue(true);
      transactions.findOneBy.mockResolvedValue(pending);
      midtrans.status.mockResolvedValue({ ...paid, amount: 1000 });
      await service.handleNotification(payload);
      expect(transactions.update).not.toHaveBeenCalled();
      expect(invoicesService.markPaid).not.toHaveBeenCalled();
    });

    it('transaksi tidak dikenal diabaikan', async () => {
      midtrans.isValidNotification.mockReturnValue(true);
      transactions.findOneBy.mockResolvedValue(null);
      await expect(
        service.handleNotification(payload),
      ).resolves.toBeUndefined();
      expect(midtrans.status).not.toHaveBeenCalled();
    });

    it('cek status gagal: dibalas error agar Midtrans mengirim ulang', async () => {
      midtrans.isValidNotification.mockReturnValue(true);
      transactions.findOneBy.mockResolvedValue(pending);
      midtrans.status.mockRejectedValue(new Error('timeout'));
      await expect(service.handleNotification(payload)).rejects.toBeInstanceOf(
        BadGatewayException,
      );
    });

    it('kedaluwarsa menandai transaksi gagal', async () => {
      midtrans.isValidNotification.mockReturnValue(true);
      transactions.findOneBy.mockResolvedValue(pending);
      midtrans.status.mockResolvedValue({
        state: 'failed',
        amount: 100000,
        method: 'qris',
      });
      await service.handleNotification({ ...payload, status_code: '407' });
      expect(transactions.update).toHaveBeenCalledWith(
        { id: 't-1', status: TransactionStatus.Pending },
        { status: TransactionStatus.Failed },
      );
    });
  });

  it('kembali dari halaman bayar: status dicek ke Midtrans', async () => {
    invoices.findOne.mockResolvedValue(invoice());
    transactions.findOne.mockResolvedValue(pending);
    midtrans.status.mockResolvedValue({
      state: 'paid',
      amount: 100000,
      method: 'qris',
    });
    transactions.update.mockResolvedValue({ affected: 1 });
    invoices.findOneByOrFail.mockResolvedValue({ status: InvoiceStatus.Paid });

    await expect(service.refreshStatus(student, 'i-1')).resolves.toEqual({
      status: InvoiceStatus.Paid,
    });
    expect(invoicesService.markPaid).toHaveBeenCalledWith('i-1', {
      stage: 'full',
      amount: 100000,
      paymentMethod: 'qris',
      gatewayFee: 0,
    });
  });

  it('kembali sebelum memilih metode: tetap belum lunas', async () => {
    invoices.findOne.mockResolvedValue(invoice());
    transactions.findOne.mockResolvedValue(pending);
    midtrans.status.mockResolvedValue({
      state: 'pending',
      amount: 0,
      method: null,
    });
    invoices.findOneByOrFail.mockResolvedValue({
      status: InvoiceStatus.Unpaid,
    });

    await expect(service.refreshStatus(student, 'i-1')).resolves.toEqual({
      status: InvoiceStatus.Unpaid,
    });
    expect(transactions.update).not.toHaveBeenCalled();
  });

  describe('user membatalkan pesanan', () => {
    const pendingOrder = (
      invoiceStatus = InvoiceStatus.Unpaid,
      status = 'pending',
    ) => ({
      ...invoice(invoiceStatus),
      order: { ...invoice().order, status, code: 'MV-ABC234' },
    });

    it('belum dibayar: pesanan dibatalkan dan admin diberi tahu', async () => {
      invoices.findOne.mockResolvedValue(pendingOrder());
      await expect(service.cancelOrder(student, 'o-1')).resolves.toEqual({
        status: 'cancelled',
      });
      expect(orderUpdate).toHaveBeenCalledWith(
        { id: 'o-1', status: 'pending' },
        { status: 'cancelled', closedAt: expect.any(Date) },
      );
      expect(invoiceUpdate).toHaveBeenCalledWith(
        { id: 'i-1', status: InvoiceStatus.Unpaid },
        { status: InvoiceStatus.Void },
      );
      expect(notifications.notifyAdmins).toHaveBeenCalled();
    });

    it('sudah dibayar: harus lewat admin', async () => {
      invoices.findOne.mockResolvedValue(pendingOrder(InvoiceStatus.Partial));
      await expect(service.cancelOrder(student, 'o-1')).rejects.toThrow(
        'Hubungi admin',
      );
      expect(orderUpdate).not.toHaveBeenCalled();
    });

    it('sudah diproses admin: tidak bisa dibatalkan sendiri', async () => {
      invoices.findOne.mockResolvedValue(
        pendingOrder(InvoiceStatus.Unpaid, 'in_progress'),
      );
      await expect(service.cancelOrder(student, 'o-1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('VA atau QR masih aktif: ditahan agar tidak terlanjur dibayar', async () => {
      invoices.findOne.mockResolvedValue(pendingOrder());
      transactions.find.mockResolvedValue([pending]);
      midtrans.status.mockResolvedValue({
        state: 'pending',
        amount: 100000,
        method: 'bca_va',
      });
      await expect(service.cancelOrder(student, 'o-1')).rejects.toThrow(
        'pembayaran yang berjalan',
      );
      expect(orderUpdate).not.toHaveBeenCalled();
    });

    it('halaman bayar dibuka tanpa memilih metode: boleh dibatalkan', async () => {
      invoices.findOne.mockResolvedValue(pendingOrder());
      transactions.find.mockResolvedValue([pending]);
      midtrans.status.mockResolvedValue({
        state: 'pending',
        amount: 0,
        method: null,
      });
      await service.cancelOrder(student, 'o-1');
      expect(transactions.update).toHaveBeenCalledWith(
        { invoiceId: 'i-1', status: TransactionStatus.Pending },
        { status: TransactionStatus.Failed },
      );
      expect(orderUpdate).toHaveBeenCalled();
    });

    it('pesanan orang lain tidak terlihat', async () => {
      invoices.findOne.mockResolvedValue(pendingOrder());
      await expect(service.cancelOrder(other, 'o-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
