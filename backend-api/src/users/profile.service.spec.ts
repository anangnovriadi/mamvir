import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from './user.entity.js';
import { ProfileService } from './profile.service.js';
import { UsersRepository } from './users.repository.js';

const user = {
  id: 'u-1',
  name: 'Rina Ayu',
  email: 'rina@mail.com',
  role: { name: RoleName.User },
  createdAt: new Date('2026-01-01T00:00:00Z'),
} as User;

describe('ProfileService', () => {
  let service: ProfileService;
  const users = { updateProfile: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: UsersRepository, useValue: users },
      ],
    }).compile();
    service = moduleRef.get(ProfileService);
  });

  it('hanya mengubah nama dan mengembalikan respons tanpa password', async () => {
    users.updateProfile.mockResolvedValue(user);

    const result = await service.update('u-1', { name: 'Rina Ayu' });

    expect(users.updateProfile).toHaveBeenCalledWith('u-1', {
      name: 'Rina Ayu',
    });
    expect(result).toEqual({
      id: 'u-1',
      name: 'Rina Ayu',
      email: 'rina@mail.com',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('404 jika akun sudah tidak ada', async () => {
    users.updateProfile.mockResolvedValue(null);
    await expect(service.update('u-1', { name: 'X' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
