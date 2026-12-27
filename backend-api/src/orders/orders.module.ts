import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from '../invoices/invoice.entity.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ServiceItem } from '../service-items/service-item.entity.js';
import { OrderMessage } from './order-message.entity.js';
import { Order } from './order.entity.js';
import { OrdersController } from './orders.controller.js';
import { OrdersPolicy } from './orders.policy.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderMessage, ServiceItem, Invoice]),
    NotificationsModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersRepository, OrdersService, OrdersPolicy],
})
export class OrdersModule {}
