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
  Put,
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
  BookSessionDto,
  CreateScheduleDto,
  UpdateScheduleDto,
} from './dto/schedule-input.dto.js';
import {
  CreateRescheduleDto,
  ReviewRescheduleDto,
} from './dto/reschedule-input.dto.js';
import {
  DEFAULT_AVAILABILITY,
  AvailabilityService,
} from './availability.service.js';
import { SaveAvailabilityDto } from './dto/availability-input.dto.js';
import { SchedulesPolicy } from './schedules.policy.js';
import { SchedulesService } from './schedules.service.js';

@Controller()
export class SchedulesController {
  constructor(
    private readonly schedulesService: SchedulesService,
    private readonly availability: AvailabilityService,
  ) {}

  /** Jam tersedia per hari, tanggal libur, dan jam bawaan. */
  @Get('schedules/availability')
  @Can(SchedulesPolicy, 'manage')
  async getAvailability() {
    return {
      days: await this.availability.week(),
      closures: await this.availability.upcomingClosures(),
      defaults: DEFAULT_AVAILABILITY,
    };
  }

  /** Admin menyimpan jam tersedia seluruh minggu dan tanggal libur sekaligus. */
  @Put('schedules/availability')
  @Can(SchedulesPolicy, 'manage')
  async saveAvailability(@Body() body: SaveAvailabilityDto) {
    return {
      ...(await this.availability.save(body.days, body.closures)),
      defaults: DEFAULT_AVAILABILITY,
    };
  }

  /**
   * Slot yang bisa dipilih mahasiswa 30 hari ke depan. excludeScheduleId: sesi yang
   * sedang dipindah, agar waktunya sendiri tidak dianggap terisi.
   */
  @Get('schedules/slots')
  @Can.Anyone()
  slots(
    @Query('excludeScheduleId', new ParseUUIDPipe({ optional: true }))
    excludeScheduleId?: string,
  ) {
    return this.availability.slots(excludeScheduleId);
  }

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

  /** Jadwal Saya untuk user: sesi dari semua pesanannya sendiri. */
  @Get('schedules/mine')
  @Can.Anyone()
  mine(@CurrentUser() user: User) {
    return this.schedulesService.mine(user);
  }

  /** Pesanan Tutoring milik user yang belum punya sesi (menunggu bayar atau dijadwalkan). */
  @Get('schedules/mine/unscheduled')
  @Can.Anyone()
  unscheduled(@CurrentUser() user: User) {
    return this.schedulesService.unscheduled(user);
  }

  /** User memilih waktu sesi untuk pesanan Tutoring yang sudah lunas. */
  @Post('schedules/mine')
  @Can.Anyone()
  book(@CurrentUser() user: User, @Body() body: BookSessionDto) {
    return this.schedulesService.book(user, body);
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

  /** User pemilik sesi mengajukan waktu baru. */
  @Post('schedules/:id/reschedule-requests')
  @Can.Anyone()
  requestReschedule(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CreateRescheduleDto,
  ) {
    return this.schedulesService.requestReschedule(user, id, body);
  }

  @Patch('reschedule-requests/:id')
  @Can(SchedulesPolicy, 'manage')
  reviewReschedule(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ReviewRescheduleDto,
  ) {
    return this.schedulesService.reviewReschedule(user, id, body);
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
