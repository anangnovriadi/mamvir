import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Not, Repository } from 'typeorm';
import {
  amountDue,
  nextStage,
  type PaymentStage,
} from '../invoices/invoice-payments.js';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { InvoicesService } from '../invoices/invoices.service.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import {
  MidtransClient,
  type MidtransNotification,
  type MidtransStatus,
} from './midtrans.client.js';
import {
  PaymentTransaction,
  TransactionStatus,
} from './payment-transaction.entity.js';

/** Nama item di halaman Midtrans, sesuai tahap pembayaran. */
const STAGE_ITEM: Record<PaymentStage, (service: string) => string> = {
  full: (service) => service,
  initial: (service) => `Pembayaran Awal ${service}`,
  final: (service) => `Pembayaran Akhir ${service}`,
};

/** Masa berlaku transaksi Midtrans, dalam menit. */
const EXPIRY_MINUTES = 60;
/** Halaman bayar lama dipakai ulang selama masih berlaku setidaknya 5 menit lagi. */
const REUSE_MARGIN_MS = 5 * 60 * 1000;

const isAdmin = (user: User) => user.role.name === RoleName.Admin;

/** Pembayaran tagihan lewat Midtrans: membuat halaman bayar dan menerima hasilnya. */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(PaymentTransaction)
    private readonly transactions: Repository<PaymentTransaction>,
    @InjectRepository(Invoice) private readonly invoices: Repository<Invoice>,
    private readonly invoicesService: InvoicesService,
    private readonly midtrans: MidtransClient,
  ) {}

  /** Tagihan yang boleh diakses: admin semua, user hanya miliknya (selain itu 404). */
  private async visibleInvoice(user: User, invoiceId: string) {
    const invoice = await this.invoices.findOne({
      where: { id: invoiceId },
      relations: { order: { service: true, user: true } },
    });
    if (!invoice || (!isAdmin(user) && invoice.order.userId !== user.id)) {
      throw new NotFoundException('Tagihan tidak ditemukan');
    }
    return invoice;
  }

  /** Halaman bayar Midtrans untuk tagihan ini; yang masih berlaku dipakai ulang. */
  async checkout(user: User, invoiceId: string) {
    const invoice = await this.visibleInvoice(user, invoiceId);
    if (invoice.order.userId !== user.id) {
      throw new ForbiddenException('Tagihan dibayar oleh user pemesan');
    }
    if (invoice.status === InvoiceStatus.Paid) {
      throw new BadRequestException('Tagihan ini sudah lunas');
    }
    if (invoice.status === InvoiceStatus.Void) {
      throw new BadRequestException(
        'Pesanan dibatalkan, tagihan tidak berlaku',
      );
    }
    if (invoice.amount <= 0) {
      throw new BadRequestException(
        'Nominal tagihan belum ditentukan. Hubungi admin.',
      );
    }
    const stage = nextStage(invoice)!;
    if (stage === 'final' && !invoice.order.deliveredAt) {
      throw new BadRequestException(
        'Pembayaran Akhir dibuka setelah hasil pengerjaan dikirim',
      );
    }
    const amount = amountDue(invoice);
    if (!this.midtrans.configured) {
      throw new ServiceUnavailableException(
        'Pembayaran online belum aktif. Hubungi admin.',
      );
    }

    const reusable = await this.transactions.findOne({
      where: {
        invoiceId,
        status: TransactionStatus.Pending,
        stage,
        amount,
        expiresAt: MoreThan(new Date(Date.now() + REUSE_MARGIN_MS)),
      },
      order: { createdAt: 'DESC' },
    });
    if (reusable) return { paymentUrl: reusable.paymentUrl };

    const { order } = invoice;
    const merchantOrderId = `${invoice.code}-${Date.now().toString(36).toUpperCase()}`;
    let created: { token: string; redirectUrl: string };
    try {
      created = await this.midtrans.createTransaction({
        orderId: merchantOrderId,
        amount,
        itemName: STAGE_ITEM[stage](order.service.name),
        customer: { name: order.user.name, email: order.user.email },
        // Midtrans menambahkan order_id, status_code, dan transaction_status di belakangnya
        finishUrl: `${this.midtrans.adminUrl}/my-services/${order.id}`,
        expiryMinutes: EXPIRY_MINUTES,
      });
    } catch (error) {
      this.logger.warn(`Gagal membuat transaksi Midtrans: ${String(error)}`);
      throw new BadGatewayException(
        'Halaman pembayaran belum bisa dibuka. Coba lagi sebentar lagi.',
      );
    }

    await this.transactions.save(
      this.transactions.create({
        invoiceId,
        merchantOrderId,
        snapToken: created.token,
        paymentUrl: created.redirectUrl,
        stage,
        amount,
        expiresAt: new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000),
      }),
    );
    return { paymentUrl: created.redirectUrl };
  }

  /** Transaksi berhasil: dicatat sekali, lalu tagihan ditandai lunas. */
  private async settle(
    transaction: PaymentTransaction,
    status: MidtransStatus,
  ) {
    if (status.amount !== transaction.amount) {
      this.logger.error(
        `Nominal ${transaction.merchantOrderId} tidak cocok: Midtrans ${status.amount}, tagihan ${transaction.amount}`,
      );
      return;
    }
    const result = await this.transactions.update(
      { id: transaction.id, status: Not(TransactionStatus.Paid) },
      {
        status: TransactionStatus.Paid,
        paidAt: new Date(),
        paymentCode: status.method,
      },
    );
    // sudah dicatat lunas oleh notifikasi atau cek status sebelumnya
    if (!result.affected) return;
    const paid = await this.invoicesService.markPaid(transaction.invoiceId, {
      stage: transaction.stage,
      amount: transaction.amount,
      paymentMethod: status.method,
      // Midtrans tidak melaporkan potongannya per transaksi
      gatewayFee: 0,
    });
    if (!paid) {
      this.logger.warn(
        `Pembayaran ${transaction.merchantOrderId} masuk, tetapi tagihannya sudah lunas atau dibatalkan`,
      );
    }
  }

  /** Menerapkan status terbaru dari Midtrans ke transaksi kita. */
  private async apply(transaction: PaymentTransaction, status: MidtransStatus) {
    if (status.state === 'paid') {
      await this.settle(transaction, status);
    } else if (status.state === 'failed') {
      await this.transactions.update(
        { id: transaction.id, status: TransactionStatus.Pending },
        { status: TransactionStatus.Failed },
      );
    }
  }

  /** Notifikasi HTTP dari server Midtrans. Status selalu dipastikan ulang lewat cek transaksi. */
  async handleNotification(payload: MidtransNotification) {
    if (!this.midtrans.isValidNotification(payload)) {
      this.logger.warn(
        `Notifikasi Midtrans ditolak: signature tidak valid (${payload.order_id ?? '-'})`,
      );
      throw new BadRequestException('Bad signature');
    }
    const transaction = await this.transactions.findOneBy({
      merchantOrderId: payload.order_id ?? '',
    });
    if (!transaction) {
      // mis. tes notifikasi dari dashboard Midtrans
      this.logger.warn(
        `Notifikasi Midtrans untuk transaksi yang tidak dikenal: ${payload.order_id}`,
      );
      return;
    }

    let status: MidtransStatus;
    try {
      status = await this.midtrans.status(transaction.merchantOrderId);
    } catch (error) {
      // balas gagal agar Midtrans mengirim ulang notifikasinya nanti
      this.logger.warn(`Cek status Midtrans gagal: ${String(error)}`);
      throw new BadGatewayException('Cek status gagal');
    }
    await this.apply(transaction, status);
  }

  /**
   * Dipanggil saat mahasiswa kembali dari halaman Midtrans: cek status transaksi terakhir.
   * Berguna juga bila notifikasi terlambat atau tidak sampai (mis. server lokal).
   */
  async refreshStatus(user: User, invoiceId: string) {
    const invoice = await this.visibleInvoice(user, invoiceId);
    const result = () =>
      this.invoices
        .findOneByOrFail({ id: invoiceId })
        .then(({ status }) => ({ status }));
    if (!nextStage(invoice) || !this.midtrans.configured) return result();
    const transaction = await this.transactions.findOne({
      where: { invoiceId, status: TransactionStatus.Pending },
      order: { createdAt: 'DESC' },
    });
    if (!transaction) return result();

    try {
      await this.apply(
        transaction,
        await this.midtrans.status(transaction.merchantOrderId),
      );
    } catch (error) {
      this.logger.warn(`Cek status Midtrans gagal: ${String(error)}`);
    }
    return result();
  }
}
