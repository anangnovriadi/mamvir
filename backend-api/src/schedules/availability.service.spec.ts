import { BadRequestException, ConflictException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import { AvailabilityService } from './availability.service.js';
import type { RescheduleRequest } from './reschedule-request.entity.js';
import type { ScheduleAvailability } from './schedule-availability.entity.js';
import type { ScheduleClosure } from './schedule-closure.entity.js';
import type { Schedule } from './schedule.entity.js';

/** Query builder tiruan: semua method berantai, hasil akhir dari getMany atau getRawAndEntities. */
function builder(result: { many?: unknown[]; raw?: unknown[] }) {
  const qb: Record<string, unknown> = {};
  for (const name of ['select', 'addSelect', 'where', 'andWhere', 'innerJoin'])
    qb[name] = () => qb;
  qb.getMany = () => Promise.resolve(result.many ?? []);
  qb.getRawAndEntities = () =>
    Promise.resolve({ entities: result.many ?? [], raw: result.raw ?? [] });
  return qb;
}

// Senin 4 Januari 2027, 10.00 WIB
const NOW = new Date('2027-01-04T03:00:00Z');
// Selasa 5 Januari 2027, 19.00 WIB
const TUESDAY_19 = new Date('2027-01-05T12:00:00Z');

describe('AvailabilityService', () => {
  const availability = { find: vi.fn(), existsBy: vi.fn() };
  const closures = { find: vi.fn(), existsBy: vi.fn() };
  let sessions: unknown[] = [];
  let proposals: { many: unknown[]; raw: unknown[] } = { many: [], raw: [] };
  const schedules = { createQueryBuilder: () => builder({ many: sessions }) };
  const requests = { createQueryBuilder: () => builder(proposals) };
  let service: AvailabilityService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    sessions = [];
    proposals = { many: [], raw: [] };
    availability.find.mockResolvedValue([
      { weekday: 1, startTime: '19:00' },
      { weekday: 2, startTime: '19:00' },
      { weekday: 2, startTime: '20:00' },
    ]);
    availability.existsBy.mockResolvedValue(true);
    closures.find.mockResolvedValue([]);
    closures.existsBy.mockResolvedValue(false);
    service = new AvailabilityService(
      availability as unknown as Repository<ScheduleAvailability>,
      closures as unknown as Repository<ScheduleClosure>,
      schedules as unknown as Repository<Schedule>,
      requests as unknown as Repository<RescheduleRequest>,
      {} as DataSource,
    );
  });

  afterEach(() => vi.useRealTimers());

  it('slot hanya dari jam yang dibuka admin dan minimal 24 jam lagi', async () => {
    const days = await service.slots();
    // Senin hari ini 19.00 kurang dari 24 jam, jadi hari pertama adalah Selasa
    expect(days[0]).toEqual({
      date: '2027-01-05',
      slots: [
        { startsAt: TUESDAY_19.toISOString(), time: '19:00', available: true },
        {
          startsAt: '2027-01-05T13:00:00.000Z',
          time: '20:00',
          available: true,
        },
      ],
    });
    expect(days[1].date).toBe('2027-01-11');
  });

  it('slot yang sudah dipilih user lain terkunci', async () => {
    sessions = [{ id: 's-a', startsAt: TUESDAY_19, durationMinutes: 60 }];
    const [tuesday] = await service.slots();
    expect(tuesday.slots.map((slot) => slot.available)).toEqual([false, true]);
  });

  it('usulan ganti jadwal yang belum diputuskan juga mengunci slot', async () => {
    proposals = {
      many: [{ id: 'r-1', scheduleId: 's-b', proposedStartsAt: TUESDAY_19 }],
      raw: [{ schedule_duration_minutes: 60 }],
    };
    const [tuesday] = await service.slots();
    expect(tuesday.slots[0].available).toBe(false);
  });

  it('saat memindah sesi, waktunya sendiri tidak dianggap terisi', async () => {
    sessions = [{ id: 's-a', startsAt: TUESDAY_19, durationMinutes: 60 }];
    const [tuesday] = await service.slots('s-a');
    expect(tuesday.slots[0].available).toBe(true);
  });

  it('sesi 90 menit ikut mengunci slot berikutnya', async () => {
    sessions = [{ id: 's-a', startsAt: TUESDAY_19, durationMinutes: 90 }];
    const [tuesday] = await service.slots();
    expect(tuesday.slots.map((slot) => slot.available)).toEqual([false, false]);
  });

  it('memesan slot yang sudah terisi ditolak', async () => {
    sessions = [{ id: 's-a', startsAt: TUESDAY_19, durationMinutes: 60 }];
    await expect(service.assertBookable(TUESDAY_19)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('jam yang tidak dibuka admin ditolak', async () => {
    availability.existsBy.mockResolvedValue(false);
    await expect(service.assertBookable(TUESDAY_19)).rejects.toThrow(
      'tidak tersedia',
    );
    expect(availability.existsBy).toHaveBeenCalledWith({
      weekday: 2,
      startTime: '19:00',
    });
  });

  it('tanggal libur tidak punya slot', async () => {
    closures.find.mockResolvedValue([{ date: '2027-01-05', note: 'Cuti' }]);
    const days = await service.slots();
    expect(days.map((day) => day.date)).not.toContain('2027-01-05');
    expect(days[0].date).toBe('2027-01-11');
  });

  it('memesan di tanggal libur ditolak', async () => {
    closures.existsBy.mockResolvedValue(true);
    await expect(service.assertBookable(TUESDAY_19)).rejects.toThrow('libur');
    expect(closures.existsBy).toHaveBeenCalledWith({ date: '2027-01-05' });
  });

  it('kurang dari 24 jam ditolak', async () => {
    await expect(
      service.assertBookable(new Date('2027-01-04T12:00:00Z')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
