import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { RoleName } from '../roles/role-name.enum.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { passwordProblem } from './password-policy.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Pendaftaran publik selalu mendapat role user; admin hanya lewat seeder. */
  async register({ name, email, password }: RegisterDto) {
    const problem = passwordProblem(password, { name, email });
    if (problem) throw new BadRequestException(problem);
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

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(
        found.user.id,
        await this.passwordHasher.hash(password),
      );
    }
    return this.issueFor(found.user);
  }

  private async issueFor(user: User): Promise<AuthResponseDto> {
    const { accessToken, expiresIn } = await this.tokens.issue(user.id, {
      method: 'password',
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
