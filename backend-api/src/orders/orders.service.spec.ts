import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoleName } from '../roles/role-name.enum.js';
import { ServiceItem } from '../service-items/service-item.entity.js';
import type { User } from '../users/user.entity.js';
import { OrderStatus } from './order-status.enum.js';
import type { Order } from './order.entity.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

const student = {
  id: 'u-1',
  name: 'Rina',
  role: { name: RoleName.User },
} as User;
const admin = {
  id: 'a-1',
  name: 'Admin',
  role: { name: RoleName.Admin },
} as User;

const service = {
  id: 6,
  category: 'tutoring',
  name: 'Bimbingan 1-on-1',
  description: null,
  price: 100000,
  unit: 'sesi',
} as ServiceItem;

const order = (status = OrderStatus.Pending) =>
  ({
    id: 'o-1',
    code: 'MV-ABC234',
    status,
    notes: null,
    service,
    user: { id: 'u-1', name: 'Rina', email: 'rina@mail.com' },
    invoice: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  }) as unknown as Order;

const notifications = {
  notify: vi.fn(),
  notifyAdmins: vi.fn(),
  notifyDiscussion: vi.fn(),
};

describe('OrdersService', () => {
  let ordersService: OrdersService;
  const repo = {
    findOne: vi.fn(),
    create: vi.fn(),
    findUnpaid: vi.fn().mockResolvedValue([]),
    findPage: vi.fn(),
    updateStatus: vi.fn(),
    listMessages: vi.fn(),
    addMessage: vi.fn(),
  };
  const services = { findOneBy: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: NotificationsService, useValue: notifications },
        { provide: OrdersRepository, useValue: repo },
        { provide: getRepositoryToken(ServiceItem), useValue: services },
      ],
    }).compile();
    ordersService = moduleRef.get(OrdersService);
  });

  it('user hanya melihat pesanannya sendiri, admin melihat semua', async () => {
    repo.findPage.mockResolvedValue([[], 0]);
    await ordersService.list(student, { page: 1, limit: 10 });
    expect(repo.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ userId: 'u-1' }),
    );

    await ordersService.list(admin, { page: 1, limit: 10 });
    expect(repo.findPage.mock.lastCall?.[0]).not.toHaveProperty('userId');
  });

  it('pesanan orang lain dijawab 404', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(ordersService.get(student, 'o-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.findOne).toHaveBeenCalledWith('o-1', { userId: 'u-1' });
  });

  it('menolak layanan yang tidak aktif', async () => {
    services.findOneBy.mockResolvedValue(null);
    await expect(
      ordersService.create(student, { serviceId: 99 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('membuat pesanan untuk user yang login', async () => {
    services.findOneBy.mockResolvedValue(service);
    repo.create.mockResolvedValue(order());
    const result = await ordersService.create(student, {
      serviceId: 6,
      notes: 'Topik stres',
      // tagihan awal memakai harga mulai layanan
      amount: 100000,
    });
    expect(repo.create).toHaveBeenCalledWith({
      userId: 'u-1',
      serviceId: 6,
      notes: 'Topik stres',
      // tagihan awal memakai harga mulai layanan
      amount: 100000,
      // Tutoring dibayar sekaligus, bukan dua tahap
      installment: false,
    });
    expect(result).toMatchObject({
      code: 'MV-ABC234',
      status: 'pending',
      service: { id: 6 },
    });
    expect(notifications.notifyAdmins).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'order_created', orderId: 'o-1' }),
    );
  });

  it('perubahan status diberitahukan ke user pemesan', async () => {
    repo.updateStatus.mockResolvedValue(true);
    repo.findOne.mockResolvedValue(
      Object.assign(order(OrderStatus.InProgress), { userId: 'u-1' }),
    );
    await ordersService.updateStatus('o-1', OrderStatus.InProgress);
    expect(notifications.notify).toHaveBeenCalledWith(
      ['u-1'],
      expect.objectContaining({
        type: 'order_status',
        title: 'Status pesanan: Berjalan',
      }),
    );
  });

  it('tidak bisa memesan layanan yang sama selama tagihannya belum dibayar', async () => {
    services.findOneBy.mockResolvedValue(service);
    repo.findUnpaid.mockResolvedValueOnce([{ id: 'o-0', code: 'MV-OLD123' }]);
    await expect(
      ordersService.create(student, { serviceId: 6 }),
    ).rejects.toThrow('MV-OLD123');
    expect(repo.findUnpaid).toHaveBeenCalledWith('u-1', 6);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('diskusi terkunci selama tagihan belum lunas', async () => {
    repo.findOne.mockResolvedValue(
      Object.assign(order(OrderStatus.Pending), {
        invoice: { status: 'unpaid' },
      }),
    );
    await expect(
      ordersService.addMessage(student, 'o-1', { body: 'Halo' }),
    ).rejects.toThrow('setelah tagihan');
    expect(repo.addMessage).not.toHaveBeenCalled();
  });

  it('diskusi ditutup untuk pesanan yang dibatalkan', async () => {
    repo.findOne.mockResolvedValue(order(OrderStatus.Cancelled));
    await expect(
      ordersService.addMessage(student, 'o-1', { body: 'Halo' }),
    ).rejects.toThrow('diskusi ditutup');
    expect(repo.addMessage).not.toHaveBeenCalled();
  });
});
