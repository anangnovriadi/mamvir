import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { Review } from './review.entity.js';
import { ReviewsService } from './reviews.service.js';

const student = {
  id: 'u-1',
  name: 'Rina Putri',
  role: { name: RoleName.User },
} as User;
const admin = {
  id: 'a-1',
  name: 'Admin',
  role: { name: RoleName.Admin },
} as User;

describe('ReviewsService', () => {
  let service: ReviewsService;
  const reviews = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  };
  const orders = { findOne: vi.fn() };
  const notifications = { notifyAdmins: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: getRepositoryToken(Review), useValue: reviews },
        { provide: getRepositoryToken(Order), useValue: orders },
        { provide: NotificationsService, useValue: notifications },
      ],
    }).compile();
    service = moduleRef.get(ReviewsService);
  });

  it('ulasan hanya untuk pesanan yang sudah selesai', async () => {
    orders.findOne.mockResolvedValue({
      id: 'o-1',
      userId: 'u-1',
      status: OrderStatus.InProgress,
      service: { name: 'Bimbingan 1-on-1' },
    });
    await expect(service.save(student, 'o-1', { rating: 5 })).rejects.toThrow(
      'setelah pesanan selesai',
    );
    expect(reviews.insert).not.toHaveBeenCalled();
  });

  it('pesanan milik orang lain dijawab 404', async () => {
    orders.findOne.mockResolvedValue(null);
    await expect(
      service.save(student, 'o-9', { rating: 5 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('admin tidak bisa menulis ulasan atas nama user', async () => {
    orders.findOne.mockResolvedValue({
      id: 'o-1',
      userId: 'u-1',
      status: OrderStatus.Completed,
      service: { name: 'Bimbingan 1-on-1' },
    });
    await expect(
      service.save(admin, 'o-1', { rating: 5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('ulasan baru disimpan dan admin diberi tahu', async () => {
    orders.findOne.mockResolvedValue({
      id: 'o-1',
      userId: 'u-1',
      status: OrderStatus.Completed,
      service: { name: 'Bimbingan 1-on-1' },
    });
    reviews.findOneBy.mockResolvedValue(null);
    reviews.findOne.mockResolvedValue({
      id: 'r-1',
      rating: 5,
      comment: 'Sangat membantu',
      createdAt: new Date(),
      updatedAt: new Date(),
      order: {
        id: 'o-1',
        code: 'MV-ABC234',
        service: { name: 'Bimbingan 1-on-1' },
      },
      user: { id: 'u-1', name: 'Rina Putri' },
    });
    const result = await service.save(student, 'o-1', {
      rating: 5,
      comment: 'Sangat membantu',
    });
    expect(reviews.insert).toHaveBeenCalledWith({
      orderId: 'o-1',
      userId: 'u-1',
      rating: 5,
      comment: 'Sangat membantu',
    });
    expect(notifications.notifyAdmins).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ rating: 5 });
  });
});
