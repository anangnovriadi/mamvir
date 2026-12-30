import { createHash } from 'node:crypto';
import { BadRequestException, Logger } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryMailTransport, MailModule } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { mailConfig } from '../config/mail.config.js';
import { PasswordResetMail } from '../mail/password-reset.mail.js';
import { UsersRepository } from '../users/users.repository.js';
import { PasswordResetToken } from './password-reset-token.entity.js';
import { PasswordResetService } from './password-reset.service.js';

const user = { id: 'u-1', name: 'Rina', email: 'rina@mail.com' };
const sha = (value: string) => createHash('sha256').update(value).digest('hex');

describe('PasswordResetService', () => {
  let service: PasswordResetService;
  let transport: InMemoryMailTransport;
  const tokens = {
    countBy: vi.fn(),
    insert: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const users = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    updatePasswordHash: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    transport = new InMemoryMailTransport();
    tokens.countBy.mockResolvedValue(0);
    const moduleRef = await Test.createTestingModule({
      imports: [
        MailModule.forRoot({ transport, from: 'Mamvir <admin@mamvir.id>' }),
      ],
      providers: [
        PasswordResetService,
        PasswordResetMail,
        { provide: getRepositoryToken(PasswordResetToken), useValue: tokens },
        { provide: UsersRepository, useValue: users },
        { provide: PasswordHasher, useValue: new PasswordHasher({ logN: 10 }) },
        {
          provide: mailConfig.KEY,
          useValue: {
            smtpUrl: '',
            from: 'Mamvir <admin@mamvir.id>',
            appUrl: 'https://app.mamvir.id',
          },
        },
      ],
    }).compile();
    service = moduleRef.get(PasswordResetService);
  });

  it('email terdaftar: menyimpan hash token dan mengirim tautan berlogo', async () => {
    users.findByEmail.mockResolvedValue(user);
    await service.request('rina@mail.com');

    const mail = transport.assertSent();
    expect(mail.subject).toBe('Atur ulang password akun Mamvir');
    expect(mail.html).toContain('cid:logo@mamvir.id');
    expect(mail.attachments.some((a) => a.cid === 'logo@mamvir.id')).toBe(true);
    const link = mail.links.find((url) => url.includes('/reset-password?'))!;
    expect(link.startsWith('https://app.mamvir.id/reset-password?token=')).toBe(
      true,
    );
    const token = new URL(link).searchParams.get('token')!;
    // yang disimpan hash-nya, bukan token mentah
    expect(tokens.insert).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u-1', tokenHash: sha(token) }),
    );
  });

  it('email tidak terdaftar atau terlalu sering: tidak mengirim apa pun, tanpa error', async () => {
    users.findByEmail.mockResolvedValue(null);
    await expect(service.request('asing@mail.com')).resolves.toBeUndefined();
    users.findByEmail.mockResolvedValue(user);
    tokens.countBy.mockResolvedValue(3);
    await service.request('rina@mail.com');
    transport.assertNotSent();
    expect(tokens.insert).not.toHaveBeenCalled();
  });

  it('pengiriman gagal: tetap tanpa error ke klien', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    users.findByEmail.mockResolvedValue(user);
    transport.failNext(new Error('SMTP down'));
    await expect(service.request('rina@mail.com')).resolves.toBeUndefined();
  });

  it('tautan valid: menyimpan password baru dan mematikan tautan lain', async () => {
    tokens.findOne.mockResolvedValue({ id: 't-1', userId: 'u-1' });
    users.findById.mockResolvedValue(user);
    tokens.update.mockResolvedValue({ affected: 1 });
    await service.reset('token-asli', 'Kopi-Senja#2027');
    expect(tokens.findOne).toHaveBeenCalledWith({
      where: expect.objectContaining({ tokenHash: sha('token-asli') }),
    });
    expect(users.updatePasswordHash).toHaveBeenCalledWith(
      'u-1',
      expect.stringMatching(/^\$scrypt/),
    );
    expect(tokens.delete).toHaveBeenCalled();
  });

  it('tautan kedaluwarsa, terpakai, atau password lemah ditolak', async () => {
    tokens.findOne.mockResolvedValue(null);
    await expect(
      service.reset('lama', 'Kopi-Senja#2027'),
    ).rejects.toBeInstanceOf(BadRequestException);

    tokens.findOne.mockResolvedValue({ id: 't-1', userId: 'u-1' });
    users.findById.mockResolvedValue(user);
    await expect(service.reset('token', 'lemah')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    // dipakai bersamaan: hanya satu yang berhasil menandai terpakai
    tokens.update.mockResolvedValue({ affected: 0 });
    await expect(
      service.reset('token', 'Kopi-Senja#2027'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(users.updatePasswordHash).not.toHaveBeenCalled();
  });
});
