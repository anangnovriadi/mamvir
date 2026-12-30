import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { User } from '../users/user.entity.js';
import { AuthService } from './auth.service.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { LoginDto } from './dto/login.dto.js';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  ResetTokenDto,
} from './dto/password-reset.dto.js';
import { PasswordResetService } from './password-reset.service.js';
import { RegisterDto } from './dto/register.dto.js';

/** Dibatasi per IP agar password dan email tidak bisa ditebak berulang-ulang (lihat ThrottlerModule). */
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Public()
  // akun baru: lebih ketat dari masuk
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  @Post('register')
  register(@Body() body: RegisterDto) {
    return this.authService.register(body);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.authService.login(body);
  }

  /** Masuk atau daftar dengan akun Google (ID token dari tombol Google). */
  @Public()
  @Post('google')
  @HttpCode(200)
  google(@Body() body: GoogleLoginDto) {
    return this.authService.loginWithGoogle(body);
  }

  /** Kirim tautan atur ulang password; jawaban selalu sama, terdaftar atau tidak. */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  @Post('forgot-password')
  @HttpCode(204)
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    await this.passwordReset.request(body.email);
  }

  /** Cek tautan atur ulang sebelum form password baru ditampilkan. */
  @Public()
  @Post('reset-password/check')
  @HttpCode(200)
  async checkResetToken(@Body() body: ResetTokenDto) {
    return { valid: await this.passwordReset.isValid(body.token) };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(204)
  async resetPassword(@Body() body: ResetPasswordDto) {
    await this.passwordReset.reset(body.token, body.password);
  }

  /** Profil user yang sedang login; 401 jika token tidak valid atau sudah kedaluwarsa. */
  @SkipThrottle()
  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: User) {
    return UserResponseDto.from(user);
  }
}
