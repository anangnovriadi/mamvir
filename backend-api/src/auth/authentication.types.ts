import type { User } from '../users/user.entity.js';

// Memberi tahu @nestjs/authentication tipe user aplikasi ini.
// Tanpa refresh token: setelah token habis (12 jam), pengguna login ulang.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    refreshTokens: false;
  }
}
