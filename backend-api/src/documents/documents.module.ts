import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { OrderMessage } from '../orders/order-message.entity.js';
import { Order } from '../orders/order.entity.js';
import { DocumentStorage } from './document-storage.service.js';
import { Document } from './document.entity.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsPolicy } from './documents.policy.js';
import { DocumentsRepository } from './documents.repository.js';
import { DocumentsService } from './documents.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Document, Order, OrderMessage]),
    NotificationsModule,
  ],
  controllers: [DocumentsController],
  providers: [
    DocumentsRepository,
    DocumentsService,
    DocumentStorage,
    DocumentsPolicy,
  ],
})
export class DocumentsModule {}
