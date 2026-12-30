import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { RoleName } from '../roles/role-name.enum.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { GoogleIdentityService } from './google-identity.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { passwordProblem } from './password-policy.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly google: GoogleIdentityService,
  ) {}

  /** Pendaftaran publik selalu mendapat role user; admin hanya lewat seeder. */
  async register({ name, email, password }: RegisterDto) {
    const problem = passwordProblem(password, { name, email });
    if (problem) throw new BadRequestException(problem);
    // email sudah dipakai: arahkan sesuai cara akun itu dibuat
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictException(
        existing.hasPassword
          ? 'Email sudah terdaftar. Silakan masuk.'
          : 'Email sudah terdaftar lewat Google. Silakan masuk dengan Google.',
      );
    }
    const user = await this.users.create({
      name,
      email,
      passwordHash: await this.passwordHasher.hash(password),
      role: RoleName.User,
    });
    return this.issueFor(user);
  }

  async login({ email, password }: LoginDto) {
    const found = await this.users.findCredentials(email);
    // verify() tetap mengecek hash palsu saat email tidak ada, agar waktu respons tidak membocorkan email terdaftar
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (!valid || !found)
      throw new UnauthorizedException('Email atau kata sandi salah');

    if (
      found.passwordHash &&
      this.passwordHasher.needsRehash(found.passwordHash)
    ) {
      await this.users.updatePasswordHash(
        found.user.id,
        await this.passwordHasher.hash(password),
      );
    }
    return this.issueFor(found.user);
  }

  /**
   * Masuk atau daftar dengan Google. Akun yang sudah tertaut masuk lewat ID Google; email yang
   * sudah terdaftar ditautkan; email baru dibuat sebagai user (role user, tanpa password).
   */
  async loginWithGoogle({ credential }: GoogleLoginDto) {
    const identity = await this.google.verify(credential);
    const linked = await this.users.findByGoogleId(identity.googleId);
    if (linked) return this.issueFor(linked, 'google');

    const existing = await this.users.findByEmail(identity.email);
    if (existing) {
      await this.users.linkGoogle(existing.id, identity.googleId);
      return this.issueFor(existing, 'google');
    }
    const user = await this.users.create({
      name: identity.name,
      email: identity.email,
      passwordHash: null,
      googleId: identity.googleId,
      role: RoleName.User,
    });
    return this.issueFor(user, 'google');
  }

  private async issueFor(
    user: User,
    method: 'password' | 'google' = 'password',
  ): Promise<AuthResponseDto> {
    const { accessToken, expiresIn } = await this.tokens.issue(user.id, {
      method,
    });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      user: UserResponseDto.from(user),
    };
  }
}
