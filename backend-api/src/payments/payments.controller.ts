import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import type { MidtransNotification } from './midtrans.client.js';
import { PaymentsService } from './payments.service.js';

/** Pembayaran tagihan lewat Midtrans. */
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /** User pemesan: alamat halaman bayar Midtrans untuk tagihannya. */
  @Post('invoices/:invoiceId/checkout')
  @Can.Anyone()
  checkout(
    @CurrentUser() user: User,
    @Param('invoiceId', ParseUUIDPipe) invoiceId: string,
  ) {
    return this.payments.checkout(user, invoiceId);
  }

  /** Cek ulang status pembayaran ke Midtrans, mis. setelah kembali dari halaman bayar. */
  @Post('invoices/:invoiceId/payment-status')
  @Can.Anyone()
  @HttpCode(200)
  refreshStatus(
    @CurrentUser() user: User,
    @Param('invoiceId', ParseUUIDPipe) invoiceId: string,
  ) {
    return this.payments.refreshStatus(user, invoiceId);
  }

  /** Notifikasi HTTP (JSON) dari server Midtrans setiap status transaksi berubah. */
  @Post('payments/midtrans/notification')
  @Public()
  @HttpCode(200)
  async notification(@Body() payload: MidtransNotification) {
    await this.payments.handleNotification(payload);
    return { ok: true };
  }
}
