import { UnauthorizedException } from '@nestjs/common';
import { GoogleIdentityService } from './google-identity.service.js';

const config = {
  clientId: '',
  clientSecret: '',
  refreshToken: '',
  loginClientId: 'web-client.apps.googleusercontent.com',
  inviteEmails: [],
};

describe('GoogleIdentityService', () => {
  const claims = (extra: Record<string, unknown>) => {
    const service = new GoogleIdentityService(config);
    vi.spyOn(
      (service as unknown as { verifier: { verify: () => unknown } }).verifier,
      'verify',
    ).mockResolvedValue({ sub: 'g-1', email: 'Rina@Mail.com', ...extra });
    return service;
  };

  it('tanpa client ID: login Google mati', async () => {
    const service = new GoogleIdentityService({ ...config, loginClientId: '' });
    expect(service.enabled).toBe(false);
    await expect(service.verify('x')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('mengambil ID Google, email huruf kecil, dan nama', async () => {
    await expect(
      claims({ email_verified: true, name: 'Rina Putri' }).verify('t'),
    ).resolves.toEqual({
      googleId: 'g-1',
      email: 'rina@mail.com',
      name: 'Rina Putri',
    });
  });

  it('menolak email yang belum diverifikasi Google', async () => {
    await expect(
      claims({ email_verified: false }).verify('t'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('token tidak sah dari Google ditolak dengan 401', async () => {
    const service = new GoogleIdentityService(config);
    await expect(service.verify('bukan.token.google')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
