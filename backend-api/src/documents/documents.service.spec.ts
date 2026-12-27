import { NotificationsService } from '../notifications/notifications.service.js';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Order } from '../orders/order.entity.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { DocumentSource } from './document-source.enum.js';
import { DocumentStorage } from './document-storage.service.js';
import { DocumentsRepository } from './documents.repository.js';
import { DocumentsService } from './documents.service.js';

const student = { id: 'u-1', role: { name: RoleName.User } } as User;
const admin = { id: 'a-1', role: { name: RoleName.Admin } } as User;
const file = (name: string, size = 100) => ({
  originalname: name,
  mimetype: 'application/pdf',
  size,
  buffer: Buffer.from('x'),
});

const notifications = {
  notify: vi.fn(),
  notifyAdmins: vi.fn(),
  notifyDiscussion: vi.fn(),
};

describe('DocumentsService', () => {
  let service: DocumentsService;
  const orders = { findOneBy: vi.fn() };
  const storage = { save: vi.fn(), remove: vi.fn(), read: vi.fn() };
  const documents = { findOne: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        DocumentsService,
        { provide: NotificationsService, useValue: notifications },
        { provide: DocumentsRepository, useValue: documents },
        { provide: DocumentStorage, useValue: storage },
        { provide: DataSource, useValue: {} },
        { provide: getRepositoryToken(Order), useValue: orders },
      ],
    }).compile();
    service = moduleRef.get(DocumentsService);
  });

  it('menolak jenis file yang tidak didukung dan file di atas 10 MB', async () => {
    await expect(
      service.upload(
        student,
        'o-1',
        DocumentSource.Discussion,
        file('setup.exe'),
      ),
    ).rejects.toThrow('Jenis file tidak didukung');
    await expect(
      service.upload(
        student,
        'o-1',
        DocumentSource.Discussion,
        file('a.pdf', 11 * 1024 * 1024),
      ),
    ).rejects.toThrow('maksimal 10 MB');
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('user hanya bisa mengunggah ke pesanannya sendiri', async () => {
    orders.findOneBy.mockResolvedValue(null);
    await expect(
      service.upload(student, 'o-1', DocumentSource.Discussion, file('a.pdf')),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(orders.findOneBy).toHaveBeenCalledWith({ id: 'o-1', userId: 'u-1' });
  });

  it('lampiran pesanan hanya dari user pemesan, bukan admin', async () => {
    orders.findOneBy.mockResolvedValue({
      id: 'o-1',
      userId: 'u-1',
      status: 'pending',
    });
    await expect(
      service.upload(
        admin,
        'o-1',
        DocumentSource.OrderAttachment,
        file('a.pdf'),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('tanpa file dijawab 400', async () => {
    await expect(
      service.upload(student, 'o-1', DocumentSource.Discussion),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('user lain tidak bisa mengunduh file pesanan orang lain', async () => {
    documents.findOne.mockResolvedValue({
      order: { userId: 'u-2' },
      storedName: 'x.pdf',
    });
    await expect(service.download(student, 'd-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(storage.read).not.toHaveBeenCalled();
  });
});
