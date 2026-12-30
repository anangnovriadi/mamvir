import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../documents/document.entity.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Order } from '../orders/order.entity.js';
import { PaymentTransaction } from '../payments/payment-transaction.entity.js';
import { Task } from '../tasks/task.entity.js';
import { PaymentReceivedMail } from '../mail/payment-received.mail.js';
import { Invoice } from './invoice.entity.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoicesPolicy } from './invoices.policy.js';
import { InvoicesRepository } from './invoices.repository.js';
import { InvoicesService } from './invoices.service.js';
import { MyInvoicesController } from './my-invoices.controller.js';
import { ReceiptService } from './receipt.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Invoice,
      Task,
      Order,
      PaymentTransaction,
      Document,
    ]),
    NotificationsModule,
  ],
  controllers: [InvoicesController, MyInvoicesController],
  providers: [
    InvoicesRepository,
    InvoicesService,
    InvoicesPolicy,
    ReceiptService,
    PaymentReceivedMail,
  ],
  // pembayaran Midtrans menandai tagihan lunas lewat InvoicesService
  exports: [InvoicesService],
})
export class InvoicesModule {}
