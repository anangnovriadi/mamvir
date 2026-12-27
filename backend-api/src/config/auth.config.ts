import type { Duration } from '@nestjs/authentication';
import { registerAs } from '@nestjs/config';

export const authConfig = registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET!,
  // sementara 12 jam; setelah itu pengguna harus login ulang
  jwtTtl: (process.env.JWT_TTL ?? '12h') as Duration,
}));
