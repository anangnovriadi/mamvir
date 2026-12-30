import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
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
  const users = {
    updateProfile: vi.fn(),
    findById: vi.fn(),
    findCredentials: vi.fn(),
    updatePasswordHash: vi.fn(),
  };
  const hasher = {
    verify: vi.fn(),
    hash: vi.fn().mockResolvedValue('hash-baru'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: UsersRepository, useValue: users },
        { provide: PasswordHasher, useValue: hasher },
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
      phone: null,
      role: 'user',
      hasPassword: true,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('nomor WhatsApp ikut disimpan bila dikirim', async () => {
    users.updateProfile.mockResolvedValue({
      id: 'u-1',
      name: 'Rina Ayu',
      email: 'rina@mail.com',
      phone: '6281234567890',
      role: { name: 'user' },
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    await service.update('u-1', { name: 'Rina Ayu', phone: '6281234567890' });
    expect(users.updateProfile).toHaveBeenCalledWith('u-1', {
      name: 'Rina Ayu',
      phone: '6281234567890',
    });
  });

  it('404 jika akun sudah tidak ada', async () => {
    users.updateProfile.mockResolvedValue(null);
    await expect(service.update('u-1', { name: 'X' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  describe('ganti password', () => {
    beforeEach(() => {
      users.findById.mockResolvedValue(user);
      users.findCredentials.mockResolvedValue({
        user,
        passwordHash: 'hash-lama',
      });
    });

    it('password lama benar dan password baru kuat: disimpan', async () => {
      hasher.verify.mockResolvedValue(true);
      await service.changePassword('u-1', {
        currentPassword: 'Lama123!',
        newPassword: 'Baru#2027x',
      });
      expect(users.updatePasswordHash).toHaveBeenCalledWith('u-1', 'hash-baru');
    });

    it('password lama salah: ditolak', async () => {
      hasher.verify.mockResolvedValue(false);
      await expect(
        service.changePassword('u-1', {
          currentPassword: 'salah',
          newPassword: 'Baru#2027x',
        }),
      ).rejects.toThrow('Password saat ini salah');
      expect(users.updatePasswordHash).not.toHaveBeenCalled();
    });

    it('password baru lemah: ditolak dengan alasannya', async () => {
      hasher.verify.mockResolvedValue(true);
      await expect(
        service.changePassword('u-1', {
          currentPassword: 'Lama123!',
          newPassword: 'pendek',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(users.updatePasswordHash).not.toHaveBeenCalled();
    });
  });
});
