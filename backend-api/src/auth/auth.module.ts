import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordResetMail } from '../mail/password-reset.mail.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { GoogleIdentityService } from './google-identity.service.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { PasswordResetToken } from './password-reset-token.entity.js';
import { PasswordResetService } from './password-reset.service.js';

@Module({
  imports: [UsersModule, TypeOrmModule.forFeature([PasswordResetToken])],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuth,
    GoogleIdentityService,
    PasswordResetService,
    PasswordResetMail,
  ],
})
export class AuthModule {}
