import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';
import { AuthService } from './auth.service.js';

const user = {
  id: 'u-1',
  name: 'Rina',
  email: 'rina@mail.com',
  role: { name: RoleName.User },
  createdAt: new Date('2026-01-01T00:00:00Z'),
} as User;

describe('AuthService', () => {
  let service: AuthService;
  const users = {
    create: vi.fn(),
    findCredentials: vi.fn(),
    updatePasswordHash: vi.fn(),
  };
  const tokens = { issue: vi.fn() };
  // biaya hash rendah agar test cepat
  const hasher = new PasswordHasher({ logN: 10 });

  beforeEach(async () => {
    vi.clearAllMocks();
    tokens.issue.mockResolvedValue({ accessToken: 'jwt', expiresIn: 43200 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: users },
        { provide: TokenService, useValue: tokens },
        { provide: PasswordHasher, useValue: hasher },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('register selalu membuat role user dan menyimpan hash, bukan password', async () => {
    users.create.mockResolvedValue(user);

    const result = await service.register({
      name: 'Rina',
      email: 'rina@mail.com',
      password: 'Senja#Biru27',
    });

    const saved = users.create.mock.calls[0][0];
    expect(saved.role).toBe(RoleName.User);
    expect(saved.passwordHash).not.toBe('Senja#Biru27');
    expect(await hasher.verify('Senja#Biru27', saved.passwordHash)).toBe(true);
    expect(result).toMatchObject({
      accessToken: 'jwt',
      tokenType: 'Bearer',
      expiresIn: 43200,
      user: { id: 'u-1', role: 'user' },
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('register meneruskan 409 saat email sudah terdaftar', async () => {
    users.create.mockRejectedValue(
      new ConflictException('Email sudah terdaftar'),
    );

    await expect(
      service.register({
        name: 'Rina',
        email: 'rina@mail.com',
        password: 'Senja#Biru27',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('register menolak kata sandi lemah tanpa menyimpan user', async () => {
    await expect(
      service.register({
        name: 'Rina',
        email: 'rina@mail.com',
        password: 'rahasia123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('login berhasil dengan password yang benar', async () => {
    users.findCredentials.mockResolvedValue({
      user,
      passwordHash: await hasher.hash('rahasia123'),
    });

    const result = await service.login({
      email: 'rina@mail.com',
      password: 'rahasia123',
    });

    expect(tokens.issue).toHaveBeenCalledWith('u-1', { method: 'password' });
    expect(Date.parse(result.expiresAt) - Date.now()).toBeGreaterThan(
      43190 * 1000,
    );
  });

  it('password salah dan email tidak terdaftar dijawab sama (401)', async () => {
    users.findCredentials.mockResolvedValueOnce({
      user,
      passwordHash: await hasher.hash('rahasia123'),
    });
    const wrongPassword = service.login({
      email: 'rina@mail.com',
      password: 'salah',
    });
    await expect(wrongPassword).rejects.toThrow(
      new UnauthorizedException('Email atau kata sandi salah'),
    );

    users.findCredentials.mockResolvedValueOnce(null);
    const unknownEmail = service.login({
      email: 'x@mail.com',
      password: 'salah',
    });
    await expect(unknownEmail).rejects.toThrow(
      new UnauthorizedException('Email atau kata sandi salah'),
    );
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});
