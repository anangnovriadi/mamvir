import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtVerifier } from '@nestjs/authentication';
import { googleConfig } from '../config/google.config.js';

export type GoogleIdentity = {
  googleId: string;
  email: string;
  name: string;
};

/** Memeriksa ID token dari tombol Google: tanda tangan Google, tujuan (client ID), dan masa berlaku. */
@Injectable()
export class GoogleIdentityService {
  private readonly verifier: JwtVerifier | null;

  constructor(
    @Inject(googleConfig.KEY)
    config: ConfigType<typeof googleConfig>,
  ) {
    this.verifier = config.loginClientId
      ? new JwtVerifier({
          jwks: 'https://www.googleapis.com/oauth2/v3/certs',
          issuer: ['https://accounts.google.com', 'accounts.google.com'],
          audience: config.loginClientId,
          clockTolerance: '30s',
        })
      : null;
  }

  get enabled() {
    return this.verifier !== null;
  }

  async verify(credential: string): Promise<GoogleIdentity> {
    if (!this.verifier) {
      throw new UnauthorizedException('Masuk dengan Google belum diaktifkan');
    }
    let claims: Record<string, unknown>;
    try {
      claims = (await this.verifier.verify(credential)) as Record<
        string,
        unknown
      >;
    } catch {
      throw new UnauthorizedException('Akun Google tidak valid, coba lagi');
    }
    const email =
      typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
    // hanya email yang sudah diverifikasi Google, agar akun orang lain tidak bisa diambil alih
    const sub = typeof claims.sub === 'string' ? claims.sub : '';
    if (!email || claims.email_verified !== true || !sub) {
      throw new UnauthorizedException('Email akun Google belum terverifikasi');
    }
    const name =
      typeof claims.name === 'string' && claims.name.trim()
        ? claims.name.trim().slice(0, 100)
        : email.split('@')[0];
    return { googleId: sub, email, name };
  }
}
