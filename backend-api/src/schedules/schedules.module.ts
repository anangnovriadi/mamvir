import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Order } from '../orders/order.entity.js';
import { Schedule } from './schedule.entity.js';
import { SchedulesController } from './schedules.controller.js';
import { SchedulesPolicy } from './schedules.policy.js';
import { SchedulesRepository } from './schedules.repository.js';
import { SchedulesService } from './schedules.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Schedule, Order]), NotificationsModule],
  controllers: [SchedulesController],
  providers: [SchedulesRepository, SchedulesService, SchedulesPolicy],
})
export class SchedulesModule {}
