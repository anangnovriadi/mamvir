import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Order } from '../orders/order.entity.js';
import { AvailabilityService } from './availability.service.js';
import { GoogleCalendarService } from './google/google-calendar.service.js';
import { GoogleController } from './google/google.controller.js';
import { RescheduleRequest } from './reschedule-request.entity.js';
import { ScheduleAvailability } from './schedule-availability.entity.js';
import { ScheduleClosure } from './schedule-closure.entity.js';
import { Schedule } from './schedule.entity.js';
import { SchedulesController } from './schedules.controller.js';
import { SchedulesPolicy } from './schedules.policy.js';
import { SchedulesRepository } from './schedules.repository.js';
import { SchedulesService } from './schedules.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Schedule,
      Order,
      RescheduleRequest,
      ScheduleAvailability,
      ScheduleClosure,
    ]),
    NotificationsModule,
  ],
  controllers: [SchedulesController, GoogleController],
  providers: [
    SchedulesRepository,
    SchedulesService,
    SchedulesPolicy,
    GoogleCalendarService,
    AvailabilityService,
  ],
})
export class SchedulesModule {}
