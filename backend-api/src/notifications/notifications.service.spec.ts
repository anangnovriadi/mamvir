import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoleName } from '../roles/role-name.enum.js';
import { User } from '../users/user.entity.js';
import { Notification } from './notification.entity.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  let service: NotificationsService;
  const notifications = { insert: vi.fn() };
  const users = { find: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    users.find.mockResolvedValue([{ id: 'a-1' }, { id: 'a-2' }]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(Notification), useValue: notifications },
        { provide: getRepositoryToken(User), useValue: users },
      ],
    }).compile();
    service = moduleRef.get(NotificationsService);
  });

  const discussion = (sender: User) => ({
    orderId: 'o-1',
    ownerId: 'u-1',
    sender,
    preview: 'Halo',
  });

  it('pesan dari user dikirim ke semua admin', async () => {
    await service.notifyDiscussion(
      discussion({
        id: 'u-1',
        name: 'Rina',
        role: { name: RoleName.User },
      } as User),
    );
    expect(notifications.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        userId: 'a-1',
        title: 'Pesan baru dari Rina',
      }),
      expect.objectContaining({ userId: 'a-2' }),
    ]);
  });

  it('pesan dari admin dikirim ke user pemesan, bukan ke admin lain', async () => {
    await service.notifyDiscussion(
      discussion({
        id: 'a-1',
        name: 'Admin',
        role: { name: RoleName.Admin },
      } as User),
    );
    expect(users.find).not.toHaveBeenCalled();
    expect(notifications.insert).toHaveBeenCalledWith([
      expect.objectContaining({ userId: 'u-1', orderId: 'o-1' }),
    ]);
  });

  it('gagal menyimpan notifikasi tidak menggagalkan aksi utama', async () => {
    notifications.insert.mockRejectedValue(new Error('db down'));
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    await expect(
      service.notify(['u-1'], {
        type: 'message' as never,
        title: 'x',
        body: 'y',
      }),
    ).resolves.toBeUndefined();
  });
});
