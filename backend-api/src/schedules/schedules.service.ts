import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { ListSchedulesQueryDto } from './dto/list-schedules-query.dto.js';
import {
  CreateScheduleDto,
  UpdateScheduleDto,
} from './dto/schedule-input.dto.js';
import { ScheduleResponseDto } from './dto/schedule-response.dto.js';
import { Schedule } from './schedule.entity.js';
import { SchedulesRepository } from './schedules.repository.js';

const WIB_FORMAT = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

@Injectable()
export class SchedulesService {
  constructor(
    private readonly schedules: SchedulesRepository,
    private readonly notifications: NotificationsService,
  ) {}

  /** Beri tahu user pemesan saat jadwal sesi dibuat atau diubah. */
  private async notifyOwner(schedule: Schedule, changed: boolean) {
    await this.notifications.notify([schedule.order.userId], {
      type: NotificationType.Schedule,
      title: changed ? 'Jadwal sesi diperbarui' : 'Sesi baru dijadwalkan',
      body: `${schedule.title}, ${WIB_FORMAT.format(schedule.startsAt)} WIB lewat Google Meet.`,
      orderId: schedule.orderId,
    });
  }

  async list({ page, limit, range, search }: ListSchedulesQueryDto) {
    const [rows, total] = await this.schedules.findPage({
      page,
      limit,
      range,
      search,
    });
    return {
      data: rows.map((schedule) => ScheduleResponseDto.from(schedule)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Sesi dalam rentang tanggal kalender (maksimal 62 hari). */
  async calendar(from: Date, to: Date) {
    const days = (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000);
    if (!(days > 0 && days <= 62)) {
      throw new BadRequestException(
        'Rentang kalender tidak valid (maksimal 62 hari)',
      );
    }
    const rows = await this.schedules.findBetween(from, to);
    return rows.map((schedule) => ScheduleResponseDto.from(schedule));
  }

  /** Jumlah sesi hari ini dan 7 hari ke depan; batas hari dari zona waktu klien. */
  async summary(dayStart: Date) {
    const day = 24 * 60 * 60 * 1000;
    const [today, week] = await Promise.all([
      this.schedules.countBetween(dayStart, new Date(dayStart.getTime() + day)),
      this.schedules.countBetween(
        dayStart,
        new Date(dayStart.getTime() + 7 * day),
      ),
    ]);
    return { today, week };
  }

  async paidOrders() {
    const orders = await this.schedules.paidOrders();
    return orders.map((order) => ({
      id: order.id,
      code: order.code,
      serviceName: order.service.name,
      customerName: order.user.name,
    }));
  }

  /** Jadwal satu pesanan: pemilik pesanan atau admin. */
  async forOrder(user: User, orderId: string) {
    const order = await this.schedules.findOrderForUser(
      orderId,
      user.role.name === RoleName.Admin ? undefined : user.id,
    );
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    const rows = await this.schedules.forOrder(orderId);
    return rows.map((schedule) => ScheduleResponseDto.from(schedule));
  }

  async create(dto: CreateScheduleDto) {
    if (!(await this.schedules.isSchedulableOrder(dto.orderId))) {
      throw new BadRequestException(
        'Jadwal hanya untuk layanan Tutoring & Asistensi yang sudah lunas',
      );
    }
    const schedule = await this.schedules.create({
      orderId: dto.orderId,
      title: dto.title,
      startsAt: new Date(dto.startsAt),
      durationMinutes: dto.durationMinutes,
      mode: dto.mode,
      location: dto.location ?? null,
      notes: dto.notes ?? null,
    });
    await this.notifyOwner(schedule, false);
    return ScheduleResponseDto.from(schedule);
  }

  async update(id: string, dto: UpdateScheduleDto) {
    if (!(await this.schedules.findOne(id)))
      throw new NotFoundException('Jadwal tidak ditemukan');
    const { startsAt, ...rest } = dto;
    const changes = Object.fromEntries(
      Object.entries({
        ...rest,
        ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
      }).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(changes).length > 0)
      await this.schedules.update(id, changes);
    const updated = (await this.schedules.findOne(id))!;
    // perubahan waktu atau link perlu diketahui user; status saja tidak
    if (
      ['startsAt', 'durationMinutes', 'location'].some((key) => key in changes)
    )
      await this.notifyOwner(updated, true);
    return ScheduleResponseDto.from(updated);
  }

  async remove(id: string) {
    if (!(await this.schedules.delete(id)))
      throw new NotFoundException('Jadwal tidak ditemukan');
  }
}
