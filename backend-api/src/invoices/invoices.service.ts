import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { mailConfig } from '../config/mail.config.js';
import { PaymentReceivedMail } from '../mail/payment-received.mail.js';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { InvoiceResponseDto } from './dto/invoice-response.dto.js';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto.js';
import { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { ServiceCategory } from '../service-items/service-category.enum.js';
import { type PaymentStage, WORK_STARTED } from './invoice-payments.js';
import { ReceiptService } from './receipt.service.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import { InvoicesRepository } from './invoices.repository.js';

const rupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;
/** Mis. 31 Des 2026, 08.45 WIB. */
const wib = (date: Date) =>
  `${new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(date)
    .replace(':', '.')} WIB`;

const STAGE_LABEL: Record<PaymentStage, string> = {
  full: 'Pembayaran',
  initial: 'Pembayaran Awal',
  final: 'Pembayaran Akhir',
};

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);

  constructor(
    private readonly invoices: InvoicesRepository,
    private readonly notifications: NotificationsService,
    private readonly receipts: ReceiptService,
    private readonly mailer: Mailer,
    @Inject(mailConfig.KEY)
    private readonly mail: ConfigType<typeof mailConfig>,
  ) {}

  async list({ page, limit, status, search }: ListInvoicesQueryDto) {
    const [rows, total] = await this.invoices.findPage({
      page,
      limit,
      status,
      search,
    });
    return {
      data: rows.map((invoice) => InvoiceResponseDto.from(invoice)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  summary() {
    return this.invoices.summary();
  }

  /** Tagihan Saya: semua tagihan dari pesanan milik user. */
  async listMine(user: User, { page, limit, status }: ListInvoicesQueryDto) {
    const [rows, total] = await this.invoices.findPage({
      page,
      limit,
      status,
      userId: user.id,
    });
    return {
      data: rows.map((invoice) => InvoiceResponseDto.from(invoice)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Jumlah tagihan user per status, untuk angka di tab Tagihan Saya. */
  async countsMine(user: User) {
    const summary = await this.invoices.summary(user.id);
    const { unpaid, partial, paid } = summary;
    return {
      // Semua juga mencakup tagihan dari pesanan yang dibatalkan
      all: unpaid.count + partial.count + paid.count + summary.void.count,
      unpaid: unpaid.count,
      partial: partial.count,
      paid: paid.count,
    };
  }

  /** Kwitansi PDF: pemilik pesanan atau admin, setelah ada pembayaran yang diterima. */
  async receipt(user: User, id: string) {
    const invoice = await this.invoices.findOne(id);
    if (
      !invoice ||
      (user.role.name !== RoleName.Admin && invoice.order.userId !== user.id)
    ) {
      throw new NotFoundException('Tagihan tidak ditemukan');
    }
    if (!WORK_STARTED.includes(invoice.status)) {
      throw new BadRequestException(
        'Kwitansi tersedia setelah pembayaran diterima',
      );
    }
    return {
      fileName: `Kwitansi ${invoice.code}.pdf`,
      pdf: await this.receipts.generate(invoice),
    };
  }

  private async findOrFail(id: string) {
    const invoice = await this.invoices.findOne(id);
    if (!invoice) throw new NotFoundException('Tagihan tidak ditemukan');
    return invoice;
  }

  /** Admin menyesuaikan nominal tagihan yang belum dibayar. */
  async update(id: string, { amount }: UpdateInvoiceDto) {
    const existing = await this.findOrFail(id);
    if (existing.status === InvoiceStatus.Void) {
      throw new BadRequestException(
        'Pesanan dibatalkan, tagihan tidak bisa diubah',
      );
    }
    if (existing.status === InvoiceStatus.Paid) {
      throw new BadRequestException(
        'Nominal tagihan yang sudah lunas tidak bisa diubah',
      );
    }
    // tagihan bisa lunas atau dibatalkan bersamaan: update bersyarat
    if (!(await this.invoices.update(id, { amount }))) {
      throw new BadRequestException('Tagihan sudah tidak bisa diubah');
    }
    return InvoiceResponseDto.from(await this.findOrFail(id));
  }

  /**
   * Satu tahap pembayaran Midtrans berhasil. Pembayaran tunggal atau Pembayaran Awal memulai
   * pengerjaan (pesanan Berjalan); Pembayaran Akhir membuka file hasil dan
   * menyelesaikan pesanan. Mengembalikan false bila tahap itu sudah tercatat atau dibatalkan.
   */
  async markPaid(
    id: string,
    payment: {
      stage: PaymentStage;
      amount: number;
      paymentMethod: string | null;
      gatewayFee: number;
    },
  ) {
    const existing = await this.findOrFail(id);
    const { order } = existing;
    const now = new Date();

    if (payment.stage === 'final') {
      const paid = await this.invoices.update(
        id,
        {
          status: InvoiceStatus.Paid,
          paidAt: now,
          paymentMethod: payment.paymentMethod,
          gatewayFee: existing.gatewayFee + payment.gatewayFee,
        },
        InvoiceStatus.Partial,
      );
      if (!paid) return false;
      await this.invoices.startDeliverableCountdown(existing.orderId, now);
      await this.invoices.moveOrder(
        existing.orderId,
        [OrderStatus.Pending, OrderStatus.InProgress],
        OrderStatus.Completed,
      );
      await this.notifications.notify([order.userId], {
        type: NotificationType.InvoicePaid,
        title: 'Pembayaran Akhir diterima',
        body: `File hasil ${order.service.name} sudah bisa dilihat dan diunduh.`,
        orderId: existing.orderId,
      });
      await this.notifications.notifyAdmins({
        type: NotificationType.InvoicePaid,
        title: `Pembayaran Akhir dari ${order.user.name}`,
        body: `${existing.code} - ${order.service.name} sebesar ${rupiah(payment.amount)}. Tagihan lunas dan pesanan selesai.`,
        orderId: existing.orderId,
      });
      this.sendPaidMail(id, 'final', payment.amount, now);
      return true;
    }

    const initial = payment.stage === 'initial';
    const paid = await this.invoices.update(
      id,
      initial
        ? {
            status: InvoiceStatus.Partial,
            initialAmount: payment.amount,
            initialPaidAt: now,
            paymentMethod: payment.paymentMethod,
            gatewayFee: payment.gatewayFee,
          }
        : {
            status: InvoiceStatus.Paid,
            paidAt: now,
            paymentMethod: payment.paymentMethod,
            gatewayFee: payment.gatewayFee,
          },
    );
    if (!paid) return false;

    // layanan selain Tutoring & Asistensi: satu tugas otomatis untuk admin saat pembayaran
    // pertama masuk; Tutoring dikerjakan lewat sesi di Jadwal
    if (order.service.category !== ServiceCategory.Tutoring) {
      await this.invoices.ensureInitialTask(
        existing.orderId,
        `Kerjakan ${order.service.name}`,
      );
    }
    // pembayaran pertama (lunas atau Pembayaran Awal) berarti pengerjaan dimulai
    await this.invoices.moveOrder(
      existing.orderId,
      [OrderStatus.Pending],
      OrderStatus.InProgress,
    );
    await this.notifications.notify([order.userId], {
      type: NotificationType.InvoicePaid,
      title: initial ? 'Pembayaran Awal diterima' : 'Pembayaran diterima',
      body: initial
        ? `${order.service.name} mulai dikerjakan. Pantau progresnya di detail pesanan.`
        : order.service.category === ServiceCategory.Tutoring
          ? `Tagihan ${order.service.name} sudah lunas. Pilih jadwal sesi Anda di Jadwal Saya.`
          : `Tagihan ${order.service.name} sudah lunas. Pesanan segera dikerjakan.`,
      orderId: existing.orderId,
    });
    await this.notifications.notifyAdmins({
      type: NotificationType.InvoicePaid,
      title: `${initial ? 'Pembayaran Awal' : 'Pembayaran'} dari ${order.user.name}`,
      body: initial
        ? `${existing.code} - ${order.service.name} sebesar ${rupiah(payment.amount)}. Pesanan siap dikerjakan.`
        : `${existing.code} - ${order.service.name} sebesar ${rupiah(existing.amount)} sudah lunas.`,
      orderId: existing.orderId,
    });
    this.sendPaidMail(id, payment.stage, payment.amount, now);
    return true;
  }

  /**
   * Email bukti pembayaran beserta kwitansi PDF ke user. Tidak ditunggu, agar notifikasi
   * Midtrans tetap cepat dijawab; kegagalan kirim hanya dicatat.
   */
  private sendPaidMail(
    id: string,
    stage: PaymentStage,
    amount: number,
    paidAt: Date,
  ) {
    void (async () => {
      // dimuat ulang agar kwitansi memakai status tagihan yang baru
      const invoice = await this.findOrFail(id);
      const { order } = invoice;
      const nextStep = {
        full:
          order.service.category === ServiceCategory.Tutoring
            ? 'Silakan pilih jadwal sesi Anda di menu Jadwal Saya.'
            : 'Pesanan Anda segera kami kerjakan.',
        initial:
          'Pesanan Anda mulai kami kerjakan. Progresnya bisa dipantau di detail pesanan.',
        final: 'File hasil pengerjaan sudah bisa dibuka dan diunduh.',
      }[stage];
      await this.mailer.send(PaymentReceivedMail, {
        to: { name: order.user.name, address: order.user.email },
        data: {
          name: order.user.name,
          stageLabel: STAGE_LABEL[stage],
          serviceName: order.service.name,
          orderCode: order.code,
          invoiceCode: invoice.code,
          amount: rupiah(amount),
          paidAt: wib(paidAt),
          nextStep,
          link: `${this.mail.appUrl}/my-services/${order.id}`,
          receipt: {
            fileName: `Kwitansi ${invoice.code}.pdf`,
            pdf: await this.receipts.generate(invoice),
          },
        },
      });
    })().catch((error: unknown) =>
      this.logger.error(`Gagal mengirim email pembayaran ${id}`, error),
    );
  }
}
