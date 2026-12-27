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
import { InvoiceStatus } from './invoice-status.enum.js';
import { InvoicesRepository } from './invoices.repository.js';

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

  async update(id: string, { status, amount }: UpdateInvoiceDto) {
    if (status === undefined && amount === undefined) {
      throw new BadRequestException('Tidak ada perubahan yang dikirim');
    }
    const existing = await this.invoices.findOne(id);
    if (!existing) throw new NotFoundException('Tagihan tidak ditemukan');
    if (existing.status === InvoiceStatus.Void) {
      throw new BadRequestException(
        'Pesanan dibatalkan, tagihan tidak bisa diubah',
      );
    }
    if (
      amount !== undefined &&
      (status ?? existing.status) === InvoiceStatus.Paid
    ) {
      throw new BadRequestException(
        'Nominal tagihan yang sudah lunas tidak bisa diubah',
      );
    }

    const changes: Parameters<InvoicesRepository['update']>[1] = {};
    if (amount !== undefined) changes.amount = amount;
    if (status !== undefined && status !== existing.status) {
      changes.status = status;
      changes.paidAt = status === InvoiceStatus.Paid ? new Date() : null;
      // dikonfirmasi admin berarti transfer langsung: tanpa potongan payment gateway
      changes.paymentMethod = null;
      changes.gatewayFee = 0;
    }
    // tagihan bisa dibatalkan bersamaan oleh pembatalan pesanan: update bersyarat
    if (
      Object.keys(changes).length > 0 &&
      !(await this.invoices.update(id, changes))
    ) {
      throw new BadRequestException(
        'Pesanan dibatalkan, tagihan tidak bisa diubah',
      );
    }
    if (changes.status === InvoiceStatus.Paid) {
      await this.invoices.ensureInitialTask(
        existing.orderId,
        `Kerjakan ${existing.order.service.name}`,
      );
      await this.notifications.notify([existing.order.userId], {
        type: NotificationType.InvoicePaid,
        title: 'Pembayaran diterima',
        body: `Tagihan ${existing.order.service.name} sudah lunas. Mentor akan segera memulai.`,
        orderId: existing.orderId,
      });
    }
    return InvoiceResponseDto.from((await this.invoices.findOne(id))!);
  }
}
