import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import {
  CalendarQueryDto,
  ListSchedulesQueryDto,
} from './dto/list-schedules-query.dto.js';
import {
  CreateScheduleDto,
  UpdateScheduleDto,
} from './dto/schedule-input.dto.js';
import { SchedulesPolicy } from './schedules.policy.js';
import { SchedulesService } from './schedules.service.js';

@Controller()
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get('schedules')
  @Can(SchedulesPolicy, 'manage')
  list(@Query() query: ListSchedulesQueryDto) {
    return this.schedulesService.list(query);
  }

  /** from dan to (ISO) dari klien: awal dan akhir tampilan bulan di zona waktu admin. */
  @Get('schedules/calendar')
  @Can(SchedulesPolicy, 'manage')
  calendar(@Query() query: CalendarQueryDto) {
    return this.schedulesService.calendar(
      new Date(query.from),
      new Date(query.to),
    );
  }

  /** dayStart: awal hari ini di zona waktu admin (ISO), agar "hari ini" sesuai jam lokal. */
  @Get('schedules/summary')
  @Can(SchedulesPolicy, 'manage')
  summary(@Query('dayStart') dayStart?: string) {
    const parsed = dayStart
      ? new Date(dayStart)
      : new Date(new Date().setHours(0, 0, 0, 0));
    return this.schedulesService.summary(
      Number.isNaN(parsed.getTime()) ? new Date() : parsed,
    );
  }

  @Get('schedules/orders')
  @Can(SchedulesPolicy, 'manage')
  paidOrders() {
    return this.schedulesService.paidOrders();
  }

  @Post('schedules')
  @Can(SchedulesPolicy, 'manage')
  create(@Body() body: CreateScheduleDto) {
    return this.schedulesService.create(body);
  }

  @Patch('schedules/:id')
  @Can(SchedulesPolicy, 'manage')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateScheduleDto,
  ) {
    return this.schedulesService.update(id, body);
  }

  @Delete('schedules/:id')
  @Can(SchedulesPolicy, 'manage')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.schedulesService.remove(id);
  }

  /** Jadwal pesanan untuk detail pesanan (user pemilik juga bisa melihat). */
  @Get('orders/:orderId/schedules')
  @Can.Anyone()
  forOrder(
    @CurrentUser() user: User,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.schedulesService.forOrder(user, orderId);
  }
}
