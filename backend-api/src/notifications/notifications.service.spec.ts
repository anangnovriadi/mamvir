import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoleName } from '../roles/role-name.enum.js';
import { User } from '../users/user.entity.js';
import { NotificationType } from './notification-type.enum.js';
import { Notification } from './notification.entity.js';
import { NotificationsService } from './notifications.service.js';
import { TelegramService } from './telegram.service.js';

describe('NotificationsService', () => {
  let service: NotificationsService;
  const notifications = { insert: vi.fn() };
  const users = { find: vi.fn() };
  const telegram = { send: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    users.find.mockResolvedValue([{ id: 'a-1' }, { id: 'a-2' }]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(Notification), useValue: notifications },
        { provide: getRepositoryToken(User), useValue: users },
        { provide: TelegramService, useValue: telegram },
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

  it('notifikasi admin diteruskan ke Telegram, kecuali dipicu admin sendiri', async () => {
    const input = {
      type: NotificationType.InvoicePaid,
      title: 'Pembayaran dari Rina',
      body: 'MV-ABC123',
    };
    await service.notifyAdmins(input, 'u-1');
    expect(telegram.send).toHaveBeenCalledWith(input);

    telegram.send.mockClear();
    await service.notifyAdmins(input, 'a-1');
    expect(telegram.send).not.toHaveBeenCalled();
  });

  it('pesanan yang belum dibayar hanya di dashboard, tidak ke Telegram', async () => {
    await service.notifyAdmins({
      type: NotificationType.OrderCreated,
      title: 'Pesanan baru dari Rina',
      body: 'Proofreading, menunggu pembayaran.',
    });
    expect(notifications.insert).toHaveBeenCalled();
    expect(telegram.send).not.toHaveBeenCalled();
  });
});
