import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersRepository } from './users.repository.js';

/** Profil milik user yang sedang login. */
@Injectable()
export class ProfileService {
  constructor(private readonly users: UsersRepository) {}

  async update(userId: string, { name }: UpdateProfileDto) {
    const user = await this.users.updateProfile(userId, { name });
    if (!user) throw new NotFoundException('Akun tidak ditemukan');
    return UserResponseDto.from(user);
  }
}
