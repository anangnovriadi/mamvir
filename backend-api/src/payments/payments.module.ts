import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from '../invoices/invoice.entity.js';
import { InvoicesModule } from '../invoices/invoices.module.js';
import { MidtransClient } from './midtrans.client.js';
import { PaymentTransaction } from './payment-transaction.entity.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentTransaction, Invoice]),
    InvoicesModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, MidtransClient],
})
export class PaymentsModule {}
