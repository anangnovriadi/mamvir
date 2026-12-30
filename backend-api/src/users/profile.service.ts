import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { passwordProblem } from '../auth/password-policy.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersRepository } from './users.repository.js';

/** Profil milik user yang sedang login. */
@Injectable()
export class ProfileService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async update(userId: string, { name, phone }: UpdateProfileDto) {
    const user = await this.users.updateProfile(userId, {
      name,
      // phone tidak dikirim: biarkan; kosong: hapus
      ...(phone !== undefined ? { phone } : {}),
    });
    if (!user) throw new NotFoundException('Akun tidak ditemukan');
    return UserResponseDto.from(user);
  }

  /** Ganti password: password lama harus benar, password baru mengikuti aturan saat daftar. */
  async changePassword(
    userId: string,
    { currentPassword, newPassword }: ChangePasswordDto,
  ) {
    const user = await this.users.findById(userId);
    const credentials = user && (await this.users.findCredentials(user.email));
    if (!user || !credentials) {
      throw new NotFoundException('Akun tidak ditemukan');
    }
    // akun Google tanpa password: langsung membuat password pertama
    if (credentials.passwordHash) {
      const valid = await this.passwordHasher.verify(
        currentPassword ?? '',
        credentials.passwordHash,
      );
      if (!valid) throw new BadRequestException('Password saat ini salah');
    }
    if (newPassword === currentPassword) {
      throw new BadRequestException(
        'Password baru harus berbeda dari password saat ini',
      );
    }
    const problem = passwordProblem(newPassword, {
      name: user.name,
      email: user.email,
    });
    if (problem) throw new BadRequestException(problem);
    await this.users.updatePasswordHash(
      userId,
      await this.passwordHasher.hash(newPassword),
    );
  }
}
