import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '@nestjs/testing';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { ScheduleMode } from './schedule.enums.js';
import type { Schedule } from './schedule.entity.js';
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
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SchedulesService,
        { provide: NotificationsService, useValue: notifications },
        { provide: SchedulesRepository, useValue: repo },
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
});
