import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { PasswordHasher } from '@nestjs/authentication';
import { Mailer } from '@nestjs/mail';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { mailConfig } from '../config/mail.config.js';
import { PasswordResetMail } from '../mail/password-reset.mail.js';
import { UsersRepository } from '../users/users.repository.js';
import { PasswordResetToken } from './password-reset-token.entity.js';
import { passwordProblem } from './password-policy.js';

/** Masa berlaku tautan atur ulang password. */
export const RESET_TOKEN_MINUTES = 30;
/** Paling banyak permintaan per akun per jam, agar email tidak bisa dibanjiri. */
const MAX_REQUESTS_PER_HOUR = 3;

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectRepository(PasswordResetToken)
    private readonly tokens: Repository<PasswordResetToken>,
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly mailer: Mailer,
    @Inject(mailConfig.KEY)
    private readonly config: ConfigType<typeof mailConfig>,
  ) {}

  /**
   * Kirim tautan atur ulang ke email yang terdaftar. Hasilnya selalu sama untuk email terdaftar
   * maupun tidak, agar tidak bisa dipakai menebak email siapa yang punya akun.
   */
  async request(email: string) {
    const user = await this.users.findByEmail(email);
    if (!user) return;
    const recent = await this.tokens.countBy({
      userId: user.id,
      createdAt: MoreThan(new Date(Date.now() - 60 * 60 * 1000)),
    });
    if (recent >= MAX_REQUESTS_PER_HOUR) return;

    const token = randomBytes(32).toString('base64url');
    await this.tokens.insert({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000),
    });
    try {
      await this.mailer.send(PasswordResetMail, {
        to: { name: user.name, address: user.email },
        data: {
          name: user.name,
          link: `${this.config.appUrl}/reset-password?token=${token}`,
          minutes: RESET_TOKEN_MINUTES,
        },
      });
    } catch (error) {
      // jawaban ke klien tetap sama; kegagalan kirim hanya dicatat
      this.logger.error('Gagal mengirim email atur ulang password', error);
    }
  }

  /** Cek tautan sebelum form ditampilkan. */
  async isValid(token: string) {
    return Boolean(await this.findValid(token));
  }

  /** Simpan password baru, lalu matikan semua tautan atur ulang milik akun itu. */
  async reset(token: string, password: string) {
    const found = await this.findValid(token);
    if (!found) {
      throw new BadRequestException(
        'Tautan sudah kedaluwarsa atau sudah dipakai. Minta tautan baru.',
      );
    }
    const user = await this.users.findById(found.userId);
    if (!user) throw new BadRequestException('Akun tidak ditemukan');
    const problem = passwordProblem(password, {
      name: user.name,
      email: user.email,
    });
    if (problem) throw new BadRequestException(problem);

    // tandai terpakai dulu dengan syarat belum terpakai: dua permintaan bersamaan tidak bisa lolos
    const claimed = await this.tokens.update(
      { id: found.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!claimed.affected) {
      throw new BadRequestException(
        'Tautan sudah kedaluwarsa atau sudah dipakai. Minta tautan baru.',
      );
    }
    await this.users.updatePasswordHash(
      user.id,
      await this.passwordHasher.hash(password),
    );
    await this.tokens.delete({ userId: user.id, usedAt: IsNull() });
  }

  private findValid(token: string) {
    if (!token) return null;
    return this.tokens.findOne({
      where: {
        tokenHash: hashToken(token),
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
  }
}
