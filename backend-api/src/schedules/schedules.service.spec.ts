import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '@nestjs/testing';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  RescheduleRequest,
  RescheduleStatus,
} from './reschedule-request.entity.js';
import { ScheduleMode } from './schedule.enums.js';
import type { Schedule } from './schedule.entity.js';
import { AvailabilityService } from './availability.service.js';
import { GoogleCalendarService } from './google/google-calendar.service.js';
import { SchedulesRepository } from './schedules.repository.js';
import { SchedulesService } from './schedules.service.js';

const schedule = {
  id: 's-1',
  title: 'Sesi 1',
  startsAt: new Date('2027-01-05T12:00:00Z'),
  durationMinutes: 90,
  mode: ScheduleMode.Online,
  location: 'https://meet.google.com/x',
  notes: null,
  status: 'scheduled',
  order: {
    id: 'o-1',
    code: 'MV-ABC234',
    service: { name: 'Bimbingan 1-on-1' },
    user: { id: 'u-1', name: 'Rina' },
  },
} as unknown as Schedule;

const google = {
  connected: false,
  createMeeting: vi.fn(),
  updateMeeting: vi.fn(),
  deleteMeeting: vi.fn(),
};

const notifications = {
  notify: vi.fn(),
  notifyAdmins: vi.fn(),
  notifyDiscussion: vi.fn(),
};

describe('SchedulesService', () => {
  let service: SchedulesService;
  const repo = {
    isSchedulableOrder: vi.fn(),
    create: vi.fn(),
    findOrderForUser: vi.fn(),
    forOrder: vi.fn(),
    countBetween: vi.fn(),
    findBetween: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    unscheduledTutoring: vi.fn(),
  };
  const requests = {
    find: vi.fn().mockResolvedValue([]),
    existsBy: vi.fn(),
    insert: vi.fn(),
    findOneBy: vi.fn(),
    update: vi.fn(),
  };

  const availability = {
    withLock: vi.fn((task: () => Promise<unknown>) => task()),
    assertBookable: vi.fn(),
    assertFree: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    google.connected = false;
    availability.assertBookable.mockResolvedValue(undefined);
    availability.assertFree.mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [
        SchedulesService,
        { provide: NotificationsService, useValue: notifications },
        { provide: SchedulesRepository, useValue: repo },
        { provide: getRepositoryToken(RescheduleRequest), useValue: requests },
        { provide: GoogleCalendarService, useValue: google },
        { provide: AvailabilityService, useValue: availability },
      ],
    }).compile();
    service = moduleRef.get(SchedulesService);
  });

  const input = {
    orderId: 'o-1',
    title: 'Sesi 1',
    startsAt: '2027-01-05T12:00:00.000Z',
    durationMinutes: 90,
    mode: ScheduleMode.Online,
  };

  it('jadwal hanya untuk pesanan yang sudah lunas', async () => {
    repo.isSchedulableOrder.mockResolvedValue(false);
    await expect(service.create(input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('menghitung waktu selesai dari durasi', async () => {
    repo.isSchedulableOrder.mockResolvedValue(true);
    repo.create.mockResolvedValue(schedule);
    const result = await service.create(input);
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        startsAt: new Date(input.startsAt),
        location: null,
        notes: null,
      }),
    );
    expect(result.endsAt).toBe('2027-01-05T13:30:00.000Z');
  });

  it('user hanya melihat jadwal pesanannya sendiri', async () => {
    const student = { id: 'u-2', role: { name: RoleName.User } } as User;
    repo.findOrderForUser.mockResolvedValue(null);
    await expect(service.forOrder(student, 'o-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.findOrderForUser).toHaveBeenCalledWith('o-1', 'u-2');
  });

  it('ringkasan memakai awal hari dari klien', async () => {
    repo.countBetween.mockResolvedValueOnce(2).mockResolvedValueOnce(5);
    const dayStart = new Date('2026-12-26T17:00:00Z'); // 00:00 WIB
    expect(await service.summary(dayStart)).toEqual({ today: 2, week: 5 });
    expect(repo.countBetween).toHaveBeenNthCalledWith(
      1,
      dayStart,
      new Date('2026-12-27T17:00:00Z'),
    );
  });

  it('kalender menolak rentang lebih dari 62 hari', async () => {
    await expect(
      service.calendar(new Date('2027-01-01'), new Date('2027-04-01')),
    ).rejects.toBeInstanceOf(BadRequestException);
    repo.findBetween.mockResolvedValue([schedule]);
    const rows = await service.calendar(
      new Date('2026-12-28'),
      new Date('2027-02-08'),
    );
    expect(rows).toHaveLength(1);
  });

  describe('ganti jadwal', () => {
    const owner = {
      id: 'u-1',
      name: 'Rina',
      role: { name: RoleName.User },
    } as User;
    const admin = {
      id: 'a-1',
      name: 'Admin',
      role: { name: RoleName.Admin },
    } as User;
    const inDays = (days: number) =>
      new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const upcoming = (startsAt: Date) =>
      Object.assign(Object.create(null), schedule, {
        startsAt,
        orderId: 'o-1',
        order: Object.assign({}, schedule.order, { userId: 'u-1' }),
      }) as Schedule;

    it('ditolak jika kurang dari 24 jam sebelum sesi', async () => {
      repo.findOne.mockResolvedValue(
        upcoming(new Date(Date.now() + 3_600_000)),
      );
      await expect(
        service.requestReschedule(owner, 's-1', {
          proposedStartsAt: inDays(3).toISOString(),
        }),
      ).rejects.toThrow('24 jam sebelum sesi');
      expect(requests.insert).not.toHaveBeenCalled();
    });

    it('user lain tidak bisa mengajukan untuk sesi orang lain', async () => {
      repo.findOne.mockResolvedValue(upcoming(inDays(3)));
      const other = {
        id: 'u-9',
        name: 'Ayu',
        role: { name: RoleName.User },
      } as User;
      await expect(
        service.requestReschedule(other, 's-1', {
          proposedStartsAt: inDays(4).toISOString(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('permintaan disimpan dan mentor diberi tahu', async () => {
      repo.findOne.mockResolvedValue(upcoming(inDays(3)));
      requests.existsBy.mockResolvedValue(false);
      await service.requestReschedule(owner, 's-1', {
        proposedStartsAt: inDays(4).toISOString(),
        reason: 'Ada ujian',
      });
      expect(requests.insert).toHaveBeenCalledWith(
        expect.objectContaining({ scheduleId: 's-1', reason: 'Ada ujian' }),
      );
      expect(notifications.notifyAdmins).toHaveBeenCalledOnce();
    });

    it('disetujui: jadwal dipindah ke waktu yang diusulkan', async () => {
      const proposed = inDays(5);
      requests.findOneBy.mockResolvedValue({
        id: 'r-1',
        scheduleId: 's-1',
        status: RescheduleStatus.Pending,
        proposedStartsAt: proposed,
      });
      repo.findOne.mockResolvedValue(upcoming(inDays(3)));
      await service.reviewReschedule(admin, 'r-1', { action: 'approve' });
      expect(repo.update).toHaveBeenCalledWith('s-1', { startsAt: proposed });
      expect(requests.update).toHaveBeenCalledWith(
        { id: 'r-1' },
        expect.objectContaining({ status: RescheduleStatus.Approved }),
      );
    });

    it('disetujui padahal waktunya sudah terisi: jadwal tidak dipindah', async () => {
      requests.findOneBy.mockResolvedValue({
        id: 'r-1',
        scheduleId: 's-1',
        status: RescheduleStatus.Pending,
        proposedStartsAt: new Date('2027-01-06T12:00:00Z'),
      });
      repo.findOne.mockResolvedValue(schedule);
      availability.assertFree.mockRejectedValue(
        new ConflictException('Waktu ini sudah dipilih user lain'),
      );
      await expect(
        service.reviewReschedule(admin, 'r-1', { action: 'approve' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repo.update).not.toHaveBeenCalled();
      expect(requests.update).not.toHaveBeenCalled();
    });

    it('menolak tanpa alasan tidak diizinkan', async () => {
      requests.findOneBy.mockResolvedValue({
        id: 'r-1',
        scheduleId: 's-1',
        status: RescheduleStatus.Pending,
        proposedStartsAt: inDays(5),
      });
      repo.findOne.mockResolvedValue(upcoming(inDays(3)));
      await expect(
        service.reviewReschedule(admin, 'r-1', { action: 'reject' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  describe('user memilih jadwal', () => {
    const owner = {
      id: 'u-1',
      name: 'Rina',
      role: { name: RoleName.User },
    } as User;
    const inHours = (hours: number) =>
      new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

    it('belum lunas: belum bisa memilih jadwal', async () => {
      repo.findOrderForUser.mockResolvedValue({ id: 'o-1' });
      repo.isSchedulableOrder.mockResolvedValue(false);
      await expect(
        service.book(owner, { orderId: 'o-1', startsAt: inHours(48) }),
      ).rejects.toThrow('setelah tagihan');
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('pesanan yang sudah punya sesi tidak bisa dipesan lagi', async () => {
      repo.findOrderForUser.mockResolvedValue({ id: 'o-1' });
      repo.isSchedulableOrder.mockResolvedValue(true);
      repo.unscheduledTutoring.mockResolvedValue([]);
      await expect(
        service.book(owner, { orderId: 'o-1', startsAt: inHours(48) }),
      ).rejects.toThrow('sudah punya sesi');
    });

    it('sesi dibuat 60 menit dan mentor diberi tahu', async () => {
      repo.findOrderForUser.mockResolvedValue({ id: 'o-1' });
      repo.isSchedulableOrder.mockResolvedValue(true);
      repo.unscheduledTutoring.mockResolvedValue([
        { id: 'o-1', service: { name: 'Simulasi Sidang' } },
      ]);
      repo.create.mockResolvedValue(schedule);
      await service.book(owner, {
        orderId: 'o-1',
        startsAt: inHours(48),
        notes: 'Latihan tanya jawab',
      });
      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Sesi Simulasi Sidang',
          durationMinutes: 60,
          location: null,
          notes: 'Latihan tanya jawab',
        }),
      );
      expect(notifications.notifyAdmins).toHaveBeenCalledOnce();
    });

    it('slot yang sudah dipilih user lain ditolak', async () => {
      repo.findOrderForUser.mockResolvedValue({ id: 'o-1' });
      repo.isSchedulableOrder.mockResolvedValue(true);
      repo.unscheduledTutoring.mockResolvedValue([
        { id: 'o-1', service: { name: 'Simulasi Sidang' } },
      ]);
      availability.assertBookable.mockRejectedValue(
        new ConflictException('Waktu ini sudah dipilih user lain'),
      );
      await expect(
        service.book(owner, { orderId: 'o-1', startsAt: inHours(48) }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repo.create).not.toHaveBeenCalled();
      expect(availability.withLock).toHaveBeenCalledOnce();
    });
  });

  describe('link Google Meet otomatis', () => {
    const owner = {
      id: 'u-1',
      name: 'Rina',
      role: { name: RoleName.User },
    } as User;
    const inHours = (hours: number) =>
      new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    const noLink = {
      ...(schedule as object),
      location: null,
      googleEventId: null,
    };

    beforeEach(() => {
      repo.findOrderForUser.mockResolvedValue({ id: 'o-1' });
      repo.isSchedulableOrder.mockResolvedValue(true);
      repo.unscheduledTutoring.mockResolvedValue([
        { id: 'o-1', service: { name: 'Simulasi Sidang' } },
      ]);
      repo.create.mockResolvedValue(noLink);
    });

    it('akun Google terhubung: link Meet langsung dibuat saat user memilih jadwal', async () => {
      google.connected = true;
      google.createMeeting.mockResolvedValue({
        eventId: 'ev-1',
        meetLink: 'https://meet.google.com/abc-defg-hij',
      });
      repo.findOne.mockResolvedValue({
        ...noLink,
        location: 'https://meet.google.com/abc-defg-hij',
        googleEventId: 'ev-1',
      });
      const result = await service.book(owner, {
        orderId: 'o-1',
        startsAt: inHours(48),
      });
      expect(repo.update).toHaveBeenCalledWith('s-1', {
        location: 'https://meet.google.com/abc-defg-hij',
        googleEventId: 'ev-1',
      });
      expect(result.location).toBe('https://meet.google.com/abc-defg-hij');
      expect(notifications.notifyAdmins).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.stringContaining('dibuat otomatis'),
        }),
      );
    });

    it('belum terhubung: sesi tetap dibuat tanpa link', async () => {
      const result = await service.book(owner, {
        orderId: 'o-1',
        startsAt: inHours(48),
      });
      expect(google.createMeeting).not.toHaveBeenCalled();
      expect(result.location).toBeNull();
    });

    it('jadwal dipindah: waktu acara Calendar ikut diperbarui', async () => {
      const linked = { ...(schedule as object), googleEventId: 'ev-1' };
      repo.findOne.mockResolvedValue(linked);
      await service.update('s-1', { startsAt: '2027-01-06T12:00:00.000Z' });
      expect(google.updateMeeting).toHaveBeenCalledWith('ev-1', linked);
      expect(google.deleteMeeting).not.toHaveBeenCalled();
    });

    it('sesi dibatalkan: acara Calendar dihapus', async () => {
      const linked = { ...(schedule as object), googleEventId: 'ev-1' };
      repo.findOne
        .mockResolvedValueOnce(linked)
        .mockResolvedValue({ ...linked, status: 'cancelled' });
      await service.update('s-1', { status: 'cancelled' as never });
      expect(google.deleteMeeting).toHaveBeenCalledWith('ev-1');
    });
  });
});
