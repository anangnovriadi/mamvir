import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { DocumentStorage } from './document-storage.service.js';
import { Document } from './document.entity.js';
import { FileRetentionService } from './file-retention.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date('2027-07-01T00:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS);

const order = (overrides: Partial<Order>) =>
  ({
    id: 'o-1',
    code: 'MV-ABC123',
    userId: 'u-1',
    service: { name: 'Proofreading' },
    status: OrderStatus.Completed,
    closedAt: null,
    deliveredAt: null,
    filesRemindedAt: null,
    invoice: null,
    ...overrides,
  }) as Order;

describe('FileRetentionService', () => {
  let service: FileRetentionService;
  let candidates: Order[];
  const orders = { update: vi.fn() };
  const documents = { find: vi.fn(), update: vi.fn() };
  const storage = { remove: vi.fn() };
  const notifications = { notify: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FileRetentionService,
        { provide: getRepositoryToken(Order), useValue: orders },
        { provide: getRepositoryToken(Document), useValue: documents },
        { provide: DocumentStorage, useValue: storage },
        { provide: NotificationsService, useValue: notifications },
        { provide: getDataSourceToken(), useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(FileRetentionService);
    vi.spyOn(
      service as unknown as { candidates: () => Promise<Order[]> },
      'candidates',
    ).mockImplementation(() => Promise.resolve(candidates));
  });

  it('mengingatkan user 7 hari sebelum masa simpan berakhir, tanpa menghapus', async () => {
    candidates = [order({ closedAt: daysAgo(175) })];
    await expect(service.run(now)).resolves.toEqual({
      reminded: 1,
      deleted: 0,
    });
    expect(orders.update).toHaveBeenCalledWith(
      { id: 'o-1' },
      { filesRemindedAt: now },
    );
    expect(notifications.notify).toHaveBeenCalledWith(
      ['u-1'],
      expect.objectContaining({ type: NotificationType.FilesExpiring }),
    );
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it('belum diingatkan: diingatkan dulu walau masa simpan sudah lewat', async () => {
    candidates = [order({ closedAt: daysAgo(400) })];
    await expect(service.run(now)).resolves.toEqual({
      reminded: 1,
      deleted: 0,
    });
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it('menghapus file setelah masa simpan berakhir dan menandainya', async () => {
    candidates = [
      order({ closedAt: daysAgo(181), filesRemindedAt: daysAgo(8) }),
    ];
    documents.find.mockResolvedValue([
      { id: 'd-1', storedName: 'a.pdf' },
      { id: 'd-2', storedName: 'b.docx' },
    ]);
    await expect(service.run(now)).resolves.toEqual({
      reminded: 0,
      deleted: 2,
    });
    expect(storage.remove).toHaveBeenCalledWith(['a.pdf', 'b.docx']);
    expect(documents.update).toHaveBeenCalledWith(expect.anything(), {
      fileDeletedAt: now,
    });
  });

  it('penyimpanan gagal: file tidak ditandai dihapus', async () => {
    candidates = [
      order({ closedAt: daysAgo(181), filesRemindedAt: daysAgo(8) }),
    ];
    documents.find.mockResolvedValue([{ id: 'd-1', storedName: 'a.pdf' }]);
    storage.remove.mockRejectedValueOnce(new Error('R2 down'));
    await expect(service.run(now)).resolves.toEqual({
      reminded: 0,
      deleted: 0,
    });
    expect(documents.update).not.toHaveBeenCalled();
  });

  it('pesanan yang masih lama tidak disentuh', async () => {
    candidates = [order({ closedAt: daysAgo(10) })];
    await expect(service.run(now)).resolves.toEqual({
      reminded: 0,
      deleted: 0,
    });
    expect(notifications.notify).not.toHaveBeenCalled();
  });
});
