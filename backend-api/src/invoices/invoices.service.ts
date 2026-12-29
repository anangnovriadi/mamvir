import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { InvoiceResponseDto } from './dto/invoice-response.dto.js';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto.js';
import { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import type { PaymentStage } from './invoice-payments.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import { InvoicesRepository } from './invoices.repository.js';

const rupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

@Injectable()
export class InvoicesService {
  constructor(
    private readonly invoices: InvoicesRepository,
    private readonly notifications: NotificationsService,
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
   * Satu tahap pembayaran Midtrans berhasil. Pembayaran tunggal membuat tugas awal untuk admin;
   * Pembayaran Awal memulai pengerjaan (pesanan Dikerjakan); Pembayaran Akhir membuka file hasil dan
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

    // pesanan dua tahap: langkah kerja diisi admin sendiri dan tampil sebagai progres ke user
    if (!initial) {
      await this.invoices.ensureInitialTask(
        existing.orderId,
        `Kerjakan ${order.service.name}`,
      );
    }
    if (initial) {
      // pembayaran awal berarti pengerjaan dimulai
      await this.invoices.moveOrder(
        existing.orderId,
        [OrderStatus.Pending],
        OrderStatus.InProgress,
      );
    }
    await this.notifications.notify([order.userId], {
      type: NotificationType.InvoicePaid,
      title: initial ? 'Pembayaran Awal diterima' : 'Pembayaran diterima',
      body: initial
        ? `${order.service.name} mulai dikerjakan. Pantau progresnya di detail pesanan.`
        : `Tagihan ${order.service.name} sudah lunas. Mentor akan segera memulai.`,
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
    return true;
  }
}
