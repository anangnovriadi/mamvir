import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TaskStatus } from './task-status.enum.js';
import type { Task } from './task.entity.js';
import { TasksRepository } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';

const task = (status = TaskStatus.Todo) =>
  ({
    id: 't-1',
    title: 'Kerjakan Proofreading',
    status,
    dueDate: null,
    completedAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    order: {
      id: 'o-1',
      code: 'MV-ABC234',
      service: { name: 'Proofreading' },
      user: { id: 'u-1', name: 'Rina' },
    },
  }) as unknown as Task;

describe('TasksService', () => {
  let service: TasksService;
  const repo = {
    findOne: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
    isPaidOrder: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [TasksService, { provide: TasksRepository, useValue: repo }],
    }).compile();
    service = moduleRef.get(TasksService);
  });

  it('tugas hanya bisa dibuat untuk pesanan yang lunas', async () => {
    repo.isPaidOrder.mockResolvedValue(false);
    await expect(
      service.create({ orderId: 'o-1', title: 'Review draf' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('membuat tugas untuk pesanan lunas', async () => {
    repo.isPaidOrder.mockResolvedValue(true);
    repo.create.mockResolvedValue(task());
    await service.create({
      orderId: 'o-1',
      title: 'Review metode',
      dueDate: '2027-01-05',
    });
    expect(repo.create).toHaveBeenCalledWith({
      orderId: 'o-1',
      title: 'Review metode',
      dueDate: '2027-01-05',
    });
  });

  it('menandai selesai mengisi waktu selesai, membuka lagi mengosongkannya', async () => {
    repo.findOne.mockResolvedValue(task());
    await service.update('t-1', { status: TaskStatus.Done });
    expect(repo.update).toHaveBeenLastCalledWith('t-1', {
      status: 'done',
      completedAt: expect.any(Date),
    });

    repo.findOne.mockResolvedValue(task(TaskStatus.Done));
    await service.update('t-1', { status: TaskStatus.Todo });
    expect(repo.update).toHaveBeenLastCalledWith('t-1', {
      status: 'todo',
      completedAt: null,
    });
  });

  it('404 untuk tugas yang tidak ada atau pesanannya belum lunas', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.update('x', { title: 'A' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.remove('x')).rejects.toBeInstanceOf(NotFoundException);
  });
});
