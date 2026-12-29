import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Order } from '../orders/order.entity.js';
import { Task } from '../tasks/task.entity.js';
import { Invoice } from './invoice.entity.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoicesPolicy } from './invoices.policy.js';
import { InvoicesRepository } from './invoices.repository.js';
import { InvoicesService } from './invoices.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Invoice, Task, Order]),
    NotificationsModule,
  ],
  controllers: [InvoicesController],
  providers: [InvoicesRepository, InvoicesService, InvoicesPolicy],
  // pembayaran Midtrans menandai tagihan lunas lewat InvoicesService
  exports: [InvoicesService],
})
export class InvoicesModule {}
