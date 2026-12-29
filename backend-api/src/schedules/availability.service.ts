import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, MoreThanOrEqual, Repository } from 'typeorm';
import type {
  AvailabilityDayDto,
  ClosureDto,
} from './dto/availability-input.dto.js';
import {
  RescheduleRequest,
  RescheduleStatus,
} from './reschedule-request.entity.js';
import { ScheduleAvailability } from './schedule-availability.entity.js';
import { ScheduleClosure } from './schedule-closure.entity.js';
import { ScheduleStatus } from './schedule.enums.js';
import { Schedule } from './schedule.entity.js';

/** Panjang satu slot yang dipilih mahasiswa. */
export const SLOT_MINUTES = 60;
/** Slot paling cepat 24 jam dari sekarang, agar mentor bisa bersiap. */
export const MIN_NOTICE_MS = 24 * 60 * 60 * 1000;
/** Mahasiswa bisa memilih sampai 30 hari ke depan. */
const WINDOW_DAYS = 30;

const HOUR_MS = 60 * 60 * 1000;
/** WIB tetap UTC+7, tanpa pergantian musim. */
const WIB_OFFSET_MS = 7 * HOUR_MS;
const LOCK_NAME = 'mamvir_schedule_booking';

/** Ketersediaan bawaan sebelum admin mengubahnya: malam hari kerja, Sabtu, dan Minggu. */
export const DEFAULT_AVAILABILITY: AvailabilityDayDto[] = [
  { weekday: 1, times: ['19:00', '20:00'] },
  { weekday: 2, times: ['19:00', '20:00'] },
  { weekday: 3, times: ['19:00', '20:00'] },
  { weekday: 4, times: ['19:00', '20:00'] },
  { weekday: 5, times: ['19:00', '20:00'] },
  { weekday: 6, times: ['09:00', '10:00', '13:00', '14:00'] },
  { weekday: 7, times: ['09:00', '10:00', '13:00', '14:00'] },
];

export type Slot = { startsAt: string; time: string; available: boolean };
export type SlotDay = { date: string; slots: Slot[] };

type Busy = { start: number; end: number };

const pad = (value: number) => String(value).padStart(2, '0');

/** Hari dan jam WIB dari sebuah waktu UTC. */
function wibParts(date: Date) {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    date: `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())}`,
    weekday: wib.getUTCDay() || 7,
    time: `${pad(wib.getUTCHours())}:${pad(wib.getUTCMinutes())}`,
  };
}

/**
 * Jam tersedia yang diatur admin dan slot yang bisa dipilih mahasiswa.
 * Slot yang sudah dipakai sesi lain atau diajukan lewat ganti jadwal tidak bisa dipilih.
 */
@Injectable()
export class AvailabilityService {
  constructor(
    @InjectRepository(ScheduleAvailability)
    private readonly availability: Repository<ScheduleAvailability>,
    @InjectRepository(ScheduleClosure)
    private readonly closures: Repository<ScheduleClosure>,
    @InjectRepository(Schedule)
    private readonly schedules: Repository<Schedule>,
    @InjectRepository(RescheduleRequest)
    private readonly requests: Repository<RescheduleRequest>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  /** Ketersediaan tujuh hari, Senin sampai Minggu, jam urut. */
  async week(): Promise<AvailabilityDayDto[]> {
    const rows = await this.availability.find({
      order: { weekday: 'ASC', startTime: 'ASC' },
    });
    return Array.from({ length: 7 }, (_, index) => ({
      weekday: index + 1,
      times: rows
        .filter((row) => row.weekday === index + 1)
        .map((row) => row.startTime),
    }));
  }

  /** Tanggal libur mulai hari ini (WIB), urut tanggal. */
  upcomingClosures(): Promise<ClosureDto[]> {
    return this.closures.find({
      select: { date: true, note: true },
      where: { date: MoreThanOrEqual(wibParts(new Date()).date) },
      order: { date: 'ASC' },
    });
  }

  /**
   * Admin menyimpan seluruh minggu dan tanggal libur sekaligus; hari yang tidak dikirim
   * dianggap libur. Tanggal libur yang sudah lewat ikut dibersihkan.
   */
  async save(days: AvailabilityDayDto[], closures?: ClosureDto[]) {
    const rows = days.flatMap((day) =>
      [...new Set(day.times)].map((startTime) => ({
        weekday: day.weekday,
        startTime,
      })),
    );
    const today = wibParts(new Date()).date;
    const offDays = [
      ...new Map(
        (closures ?? [])
          .filter((closure) => closure.date >= today)
          .map((closure) => [closure.date, closure.note ?? null]),
      ),
    ].map(([date, note]) => ({ date, note }));
    await this.dataSource.transaction(async (manager) => {
      await manager.clear(ScheduleAvailability);
      if (rows.length) await manager.insert(ScheduleAvailability, rows);
      if (closures) {
        await manager.clear(ScheduleClosure);
        if (offDays.length) await manager.insert(ScheduleClosure, offDays);
      }
    });
    return { days: await this.week(), closures: await this.upcomingClosures() };
  }

  /** Waktu yang sudah terisi: sesi terjadwal dan usulan ganti jadwal yang belum diputuskan. */
  private async busy(from: Date, to: Date, excludeScheduleId?: string) {
    // sesi yang mulai sedikit sebelum rentang tetap bisa menabrak slot pertama
    const since = new Date(from.getTime() - 8 * HOUR_MS);
    const sessions = await this.schedules
      .createQueryBuilder('schedule')
      .select(['schedule.id', 'schedule.startsAt', 'schedule.durationMinutes'])
      .where('schedule.status = :scheduled', {
        scheduled: ScheduleStatus.Scheduled,
      })
      .andWhere('schedule.startsAt >= :since AND schedule.startsAt < :to', {
        since,
        to,
      })
      .getMany();
    const proposals = await this.requests
      .createQueryBuilder('request')
      .innerJoin('request.schedule', 'schedule')
      .select(['request.id', 'request.scheduleId', 'request.proposedStartsAt'])
      .addSelect('schedule.durationMinutes')
      .where('request.status = :pending', {
        pending: RescheduleStatus.Pending,
      })
      .andWhere(
        'request.proposedStartsAt >= :since AND request.proposedStartsAt < :to',
        { since, to },
      )
      .getRawAndEntities();

    const busy: Busy[] = sessions
      .filter((session) => session.id !== excludeScheduleId)
      .map((session) => ({
        start: session.startsAt.getTime(),
        end: session.startsAt.getTime() + session.durationMinutes * 60_000,
      }));
    proposals.entities.forEach((request, index) => {
      if (request.scheduleId === excludeScheduleId) return;
      const minutes = Number(
        (proposals.raw[index] as Record<string, unknown>)[
          'schedule_duration_minutes'
        ] ?? SLOT_MINUTES,
      );
      busy.push({
        start: request.proposedStartsAt.getTime(),
        end: request.proposedStartsAt.getTime() + minutes * 60_000,
      });
    });
    return busy;
  }

  private static overlaps(busy: Busy[], start: number) {
    const end = start + SLOT_MINUTES * 60_000;
    return busy.some((item) => item.start < end && item.end > start);
  }

  /**
   * Slot 30 hari ke depan untuk mahasiswa. excludeScheduleId: sesi yang sedang dipindah,
   * agar waktunya sendiri tidak dianggap terisi.
   */
  async slots(excludeScheduleId?: string): Promise<SlotDay[]> {
    const now = Date.now();
    const earliest = now + MIN_NOTICE_MS;
    const week = await this.week();
    const closed = new Set(
      (await this.upcomingClosures()).map((closure) => closure.date),
    );
    const today = wibParts(new Date(now)).date;
    const [year, month, day] = today.split('-').map(Number);

    const candidates: { date: string; time: string; start: number }[] = [];
    for (let offset = 0; offset <= WINDOW_DAYS; offset++) {
      const midnight = Date.UTC(year, month - 1, day + offset) - WIB_OFFSET_MS;
      const { date, weekday } = wibParts(new Date(midnight));
      if (closed.has(date)) continue;
      for (const time of week[weekday - 1].times) {
        const [hour, minute] = time.split(':').map(Number);
        const start = midnight + hour * HOUR_MS + minute * 60_000;
        if (start >= earliest) candidates.push({ date, time, start });
      }
    }
    if (!candidates.length) return [];

    const busy = await this.busy(
      new Date(candidates[0].start),
      new Date(candidates.at(-1)!.start + SLOT_MINUTES * 60_000),
      excludeScheduleId,
    );
    const days = new Map<string, Slot[]>();
    for (const candidate of candidates) {
      const list = days.get(candidate.date) ?? [];
      list.push({
        startsAt: new Date(candidate.start).toISOString(),
        time: candidate.time,
        available: !AvailabilityService.overlaps(busy, candidate.start),
      });
      days.set(candidate.date, list);
    }
    return [...days].map(([date, slots]) => ({ date, slots }));
  }

  /** Slot dipilih mahasiswa: harus jam yang dibuka admin, cukup jauh, dan belum terisi. */
  async assertBookable(startsAt: Date, excludeScheduleId?: string) {
    const start = startsAt.getTime();
    if (start - Date.now() < MIN_NOTICE_MS) {
      throw new BadRequestException('Pilih waktu minimal 24 jam dari sekarang');
    }
    if (start - Date.now() > (WINDOW_DAYS + 1) * 24 * HOUR_MS) {
      throw new BadRequestException(
        `Jadwal bisa dipilih paling jauh ${WINDOW_DAYS} hari ke depan`,
      );
    }
    const { date, weekday, time } = wibParts(startsAt);
    if (await this.closures.existsBy({ date })) {
      throw new BadRequestException(
        'Mentor libur di tanggal ini. Pilih tanggal lain.',
      );
    }
    const open = await this.availability.existsBy({ weekday, startTime: time });
    if (!open) {
      throw new BadRequestException(
        'Waktu ini tidak tersedia. Pilih salah satu jam yang tersedia.',
      );
    }
    await this.assertFree(startsAt, excludeScheduleId);
  }

  /** Tidak ada sesi atau usulan ganti jadwal lain di waktu ini. */
  async assertFree(startsAt: Date, excludeScheduleId?: string) {
    const start = startsAt.getTime();
    const busy = await this.busy(
      startsAt,
      new Date(start + SLOT_MINUTES * 60_000),
      excludeScheduleId,
    );
    if (AvailabilityService.overlaps(busy, start)) {
      throw new ConflictException(
        'Waktu ini sudah dipilih user lain. Silakan pilih waktu lain.',
      );
    }
  }

  /**
   * Cek slot lalu simpan dalam satu antrean, agar dua mahasiswa yang menekan simpan
   * bersamaan tidak mendapat slot yang sama.
   */
  async withLock<T>(task: () => Promise<T>): Promise<T> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      const [row] = (await runner.query('SELECT GET_LOCK(?, 10) AS locked', [
        LOCK_NAME,
      ])) as { locked: number | string | null }[];
      if (Number(row?.locked) !== 1) {
        throw new ConflictException(
          'Sedang banyak yang memilih jadwal. Coba lagi sebentar.',
        );
      }
      try {
        return await task();
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
      }
    } finally {
      await runner.release();
    }
  }
}
