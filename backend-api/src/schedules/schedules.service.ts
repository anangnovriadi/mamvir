import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { ListSchedulesQueryDto } from './dto/list-schedules-query.dto.js';
import {
  BookSessionDto,
  CreateScheduleDto,
  UpdateScheduleDto,
} from './dto/schedule-input.dto.js';
import { ScheduleResponseDto } from './dto/schedule-response.dto.js';
import {
  CreateRescheduleDto,
  ReviewRescheduleDto,
} from './dto/reschedule-input.dto.js';
import {
  RescheduleRequest,
  RescheduleStatus,
} from './reschedule-request.entity.js';
import { ScheduleMode, ScheduleStatus } from './schedule.enums.js';
import { Schedule } from './schedule.entity.js';
import {
  AvailabilityService,
  MIN_NOTICE_MS,
  SLOT_MINUTES,
} from './availability.service.js';
import { GoogleCalendarService } from './google/google-calendar.service.js';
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
export class SchedulesService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchedulesService.name);

  constructor(
    private readonly schedules: SchedulesRepository,
    private readonly notifications: NotificationsService,
    @InjectRepository(RescheduleRequest)
    private readonly requests: Repository<RescheduleRequest>,
    private readonly google: GoogleCalendarService,
    private readonly availability: AvailabilityService,
  ) {}

  /** Akun Google baru diisi di .env: sesi mendatang yang belum punya link langsung dibuatkan. */
  onApplicationBootstrap() {
    if (!this.google.connected) return;
    this.syncMeetLinks()
      .then((created) => {
        if (created) this.logger.log(`${created} sesi mendapat link Meet`);
      })
      .catch((error: unknown) =>
        this.logger.warn(`Gagal membuat link Meet: ${String(error)}`),
      );
  }

  /** Buat link Google Meet otomatis untuk sesi online yang belum punya link. */
  private async attachMeeting(schedule: Schedule) {
    if (
      schedule.mode !== ScheduleMode.Online ||
      schedule.status !== ScheduleStatus.Scheduled ||
      schedule.location ||
      schedule.googleEventId ||
      !this.google.connected
    )
      return schedule;
    const meeting = await this.google.createMeeting(schedule);
    if (!meeting) return schedule;
    await this.schedules.update(schedule.id, {
      location: meeting.meetLink,
      googleEventId: meeting.eventId,
    });
    return (await this.schedules.findOne(schedule.id))!;
  }

  /** Saat server menyala dengan akun Google: buatkan link untuk sesi mendatang yang belum punya. */
  async syncMeetLinks() {
    const rows = await this.schedules.upcomingWithoutLink();
    let created = 0;
    for (const row of rows) {
      const updated = await this.attachMeeting(row);
      if (updated.location) {
        created += 1;
        await this.notifyOwner(updated, true);
      }
    }
    return created;
  }

  /** Sertakan permintaan ganti jadwal terbaru pada tiap sesi. */
  private async withRequests(rows: Schedule[]) {
    const latest = new Map<string, RescheduleRequest>();
    if (rows.length) {
      const found = await this.requests.find({
        where: { scheduleId: In(rows.map((row) => row.id)) },
        order: { createdAt: 'DESC' },
      });
      for (const request of found) {
        if (!latest.has(request.scheduleId))
          latest.set(request.scheduleId, request);
      }
    }
    return rows.map((row) => ScheduleResponseDto.from(row, latest.get(row.id)));
  }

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
      data: await this.withRequests(rows),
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
    return this.withRequests(rows);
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
  /** Pesanan Tutoring yang belum dijadwalkan, beserta status tagihannya. */
  async unscheduled(user: User) {
    const orders = await this.schedules.unscheduledTutoring(user.id);
    return orders.map((order) => ({
      orderId: order.id,
      code: order.code,
      serviceName: order.service.name,
      createdAt: order.createdAt.toISOString(),
      invoice: order.invoice
        ? {
            id: order.invoice.id,
            code: order.invoice.code,
            amount: order.invoice.amount,
            status: order.invoice.status,
          }
        : null,
    }));
  }

  /** Jadwal Saya: semua sesi user dari seluruh pesanannya. */
  async mine(user: User) {
    const rows = await this.schedules.forUser(user.id);
    return this.withRequests(rows);
  }

  async forOrder(user: User, orderId: string) {
    const order = await this.schedules.findOrderForUser(
      orderId,
      user.role.name === RoleName.Admin ? undefined : user.id,
    );
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    const rows = await this.schedules.forOrder(orderId);
    return this.withRequests(rows);
  }

  /** User memilih salah satu slot yang dibuka admin; slot yang sudah terisi ditolak. */
  async book(user: User, dto: BookSessionDto) {
    const order = await this.schedules.findOrderForUser(dto.orderId, user.id);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    if (!(await this.schedules.isSchedulableOrder(dto.orderId))) {
      throw new BadRequestException(
        'Jadwal bisa dipilih setelah tagihan Tutoring & Asistensi lunas',
      );
    }
    const unscheduled = await this.schedules.unscheduledTutoring(user.id);
    if (!unscheduled.some((item) => item.id === dto.orderId)) {
      throw new ConflictException(
        'Pesanan ini sudah punya sesi terjadwal. Gunakan Ganti Jadwal untuk memindahkannya.',
      );
    }
    const startsAt = new Date(dto.startsAt);
    const service = unscheduled.find(
      (item) => item.id === dto.orderId,
    )!.service;
    const created = await this.availability.withLock(async () => {
      await this.availability.assertBookable(startsAt);
      return this.schedules.create({
        orderId: dto.orderId,
        title: `Sesi ${service.name}`,
        startsAt,
        durationMinutes: SLOT_MINUTES,
        mode: ScheduleMode.Online,
        location: null,
        notes: dto.notes ?? null,
        googleEventId: null,
      });
    });
    const schedule = await this.attachMeeting(created);
    await this.notifications.notifyAdmins({
      type: NotificationType.Schedule,
      title: `${user.name} memilih jadwal sesi`,
      body: `${schedule.title}, ${WIB_FORMAT.format(startsAt)} WIB. ${schedule.location ? 'Link Google Meet sudah dibuat otomatis.' : 'Tambahkan link Google Meet.'}`,
      orderId: dto.orderId,
    });
    const [result] = await this.withRequests([schedule]);
    return result;
  }

  async create(dto: CreateScheduleDto) {
    if (!(await this.schedules.isSchedulableOrder(dto.orderId))) {
      throw new BadRequestException(
        'Jadwal hanya untuk layanan Tutoring & Asistensi yang sudah lunas',
      );
    }
    const schedule = await this.schedules
      .create({
        orderId: dto.orderId,
        title: dto.title,
        startsAt: new Date(dto.startsAt),
        durationMinutes: dto.durationMinutes,
        mode: dto.mode,
        location: dto.location ?? null,
        notes: dto.notes ?? null,
        googleEventId: null,
      })
      .then((created) => this.attachMeeting(created));
    await this.notifyOwner(schedule, false);
    return ScheduleResponseDto.from(schedule);
  }

  async update(id: string, dto: UpdateScheduleDto) {
    const before = await this.schedules.findOne(id);
    if (!before) throw new NotFoundException('Jadwal tidak ditemukan');
    const { startsAt, ...rest } = dto;
    const changes = Object.fromEntries(
      Object.entries({
        ...rest,
        ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
      }).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(changes).length > 0)
      await this.schedules.update(id, changes);
    let updated = (await this.schedules.findOne(id))!;

    if (updated.googleEventId) {
      const dropEvent =
        updated.status === ScheduleStatus.Cancelled ||
        updated.mode !== ScheduleMode.Online ||
        updated.location !== before.location;
      if (dropEvent) {
        // link otomatis diganti manual, sesi dibatalkan, atau jadi tatap muka
        await this.google.deleteMeeting(updated.googleEventId);
        await this.schedules.update(id, {
          googleEventId: null,
          ...(updated.location === before.location ? { location: null } : {}),
        });
        updated = (await this.schedules.findOne(id))!;
      } else if (
        ['startsAt', 'durationMinutes', 'title', 'notes'].some(
          (key) => key in changes,
        )
      ) {
        await this.google.updateMeeting(updated.googleEventId, updated);
      }
    }
    updated = await this.attachMeeting(updated);

    // perubahan waktu atau link perlu diketahui user; status saja tidak
    if (
      ['startsAt', 'durationMinutes'].some((key) => key in changes) ||
      updated.location !== before.location
    )
      await this.notifyOwner(updated, true);
    return ScheduleResponseDto.from(updated);
  }

  async remove(id: string) {
    const schedule = await this.schedules.findOne(id);
    if (!schedule || !(await this.schedules.delete(id)))
      throw new NotFoundException('Jadwal tidak ditemukan');
    if (schedule.googleEventId)
      await this.google.deleteMeeting(schedule.googleEventId);
  }

  /** User mengajukan slot baru dari jam yang dibuka admin; paling lambat H-1 sebelum sesi. */
  async requestReschedule(user: User, id: string, dto: CreateRescheduleDto) {
    const schedule = await this.schedules.findOne(id);
    if (!schedule || schedule.order.userId !== user.id) {
      throw new NotFoundException('Jadwal tidak ditemukan');
    }
    if (schedule.status !== ScheduleStatus.Scheduled) {
      throw new BadRequestException('Sesi ini sudah selesai atau dibatalkan');
    }
    const now = Date.now();
    if (schedule.startsAt.getTime() - now < MIN_NOTICE_MS) {
      throw new BadRequestException(
        'Ganti jadwal paling lambat 24 jam sebelum sesi dimulai',
      );
    }
    const proposed = new Date(dto.proposedStartsAt);
    if (proposed.getTime() === schedule.startsAt.getTime()) {
      throw new BadRequestException('Waktu baru sama dengan jadwal sekarang');
    }
    if (
      await this.requests.existsBy({
        scheduleId: id,
        status: RescheduleStatus.Pending,
      })
    ) {
      throw new ConflictException(
        'Permintaan ganti jadwal sebelumnya masih menunggu persetujuan',
      );
    }
    // usulan ikut memesan slot sampai diputuskan, agar tidak diambil mahasiswa lain
    await this.availability.withLock(async () => {
      await this.availability.assertBookable(proposed, id);
      await this.requests.insert({
        scheduleId: id,
        userId: user.id,
        proposedStartsAt: proposed,
        reason: dto.reason || null,
      });
    });
    await this.notifications.notifyAdmins({
      type: NotificationType.Schedule,
      title: `${user.name} minta ganti jadwal`,
      body: `${schedule.title}: dari ${WIB_FORMAT.format(schedule.startsAt)} ke ${WIB_FORMAT.format(proposed)} WIB.`,
      orderId: schedule.orderId,
    });
    const [result] = await this.withRequests([schedule]);
    return result;
  }

  /** Mentor menyetujui (jadwal dipindah) atau menolak dengan alasan. */
  async reviewReschedule(
    admin: User,
    requestId: string,
    dto: ReviewRescheduleDto,
  ) {
    const request = await this.requests.findOneBy({ id: requestId });
    if (!request) throw new NotFoundException('Permintaan tidak ditemukan');
    if (request.status !== RescheduleStatus.Pending) {
      throw new BadRequestException('Permintaan ini sudah diproses');
    }
    const schedule = await this.schedules.findOne(request.scheduleId);
    if (!schedule) throw new NotFoundException('Jadwal tidak ditemukan');

    if (dto.action === 'approve') {
      await this.availability.withLock(async () => {
        // usulan ini sendiri tidak dihitung; yang dicek sesi lain di waktu itu
        await this.availability.assertFree(
          request.proposedStartsAt,
          schedule.id,
        );
        await this.schedules.update(schedule.id, {
          startsAt: request.proposedStartsAt,
        });
      });
    } else if (!dto.note) {
      throw new BadRequestException('Alasan penolakan wajib diisi');
    }
    await this.requests.update(
      { id: requestId },
      {
        status:
          dto.action === 'approve'
            ? RescheduleStatus.Approved
            : RescheduleStatus.Rejected,
        responseNote: dto.note || null,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
    );

    const updated = (await this.schedules.findOne(schedule.id))!;
    if (dto.action === 'approve') {
      if (updated.googleEventId)
        await this.google.updateMeeting(updated.googleEventId, updated);
      await this.notifyOwner(updated, true);
    } else {
      await this.notifications.notify([schedule.order.userId], {
        type: NotificationType.Schedule,
        title: 'Permintaan ganti jadwal ditolak',
        body: `${schedule.title} tetap ${WIB_FORMAT.format(schedule.startsAt)} WIB. ${dto.note}`,
        orderId: schedule.orderId,
      });
    }
    const [result] = await this.withRequests([updated]);
    return result;
  }
}
