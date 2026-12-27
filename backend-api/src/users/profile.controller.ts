import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { ProfileService } from './profile.service.js';
import type { User } from './user.entity.js';

/** Setiap user yang login hanya bisa membaca dan mengubah akunnya sendiri. */
@Controller('profile')
@Can.Anyone()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  get(@CurrentUser() user: User) {
    return UserResponseDto.from(user);
  }

  @Patch()
  update(@CurrentUser('id') userId: string, @Body() body: UpdateProfileDto) {
    return this.profileService.update(userId, body);
  }
}
