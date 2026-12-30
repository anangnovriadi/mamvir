import { Logger } from '@nestjs/common';
import { GoogleCalendarService } from './google-calendar.service.js';

const config = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  refreshToken: 'rt',
  loginClientId: '',
  inviteEmails: [] as string[],
};

const meeting = {
  id: 's-1',
  title: 'Sesi Simulasi Sidang',
  startsAt: new Date('2027-01-05T12:00:00Z'),
  durationMinutes: 60,
  notes: null,
  order: {
    code: 'MV-ABC234',
    service: { name: 'Simulasi Sidang' },
    user: { email: 'rina@mail.com' },
  },
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe('GoogleCalendarService', () => {
  let service: GoogleCalendarService;
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    service = new GoogleCalendarService(config);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('tanpa refresh token: link Meet diisi manual', () => {
    expect(service.connected).toBe(true);
    expect(
      new GoogleCalendarService({ ...config, refreshToken: '' }).connected,
    ).toBe(false);
  });

  it('access token diambil dari refresh token di .env', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: 'at', expires_in: 3600 }))
      .mockResolvedValueOnce(
        json({ id: 'ev-1', hangoutLink: 'https://meet.google.com/abc' }),
      );
    await service.createMeeting(meeting);
    const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1]
      .body as URLSearchParams;
    expect(body.get('refresh_token')).toBe('rt');
    expect(body.get('grant_type')).toBe('refresh_token');
    expect(
      (fetchMock.mock.calls[1] as [string, RequestInit])[1].headers,
    ).toMatchObject({ Authorization: 'Bearer at' });
  });

  it('membuat acara dengan Google Meet dan mengundang user', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: 'at', expires_in: 3600 }))
      .mockResolvedValueOnce(
        json({ id: 'ev-1', hangoutLink: 'https://meet.google.com/abc' }),
      );
    const result = await service.createMeeting(meeting);
    expect(result).toEqual({
      eventId: 'ev-1',
      meetLink: 'https://meet.google.com/abc',
    });
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toContain('conferenceDataVersion=1');
    const body = JSON.parse(init.body as string);
    expect(body.attendees).toEqual([{ email: 'rina@mail.com' }]);
    expect(body.end.dateTime).toBe('2027-01-05T13:00:00.000Z');
    expect(body.conferenceData.createRequest.conferenceSolutionKey).toEqual({
      type: 'hangoutsMeet',
    });
  });

  it('email tim ikut diundang dan otomatis menerima, tanpa duplikat', async () => {
    service = new GoogleCalendarService({
      ...config,
      inviteEmails: ['admin@mamvir.id', 'rina@mail.com'],
    });
    fetchMock
      .mockResolvedValueOnce(json({ access_token: 'at', expires_in: 3600 }))
      .mockResolvedValueOnce(
        json({ id: 'ev-1', hangoutLink: 'https://meet.google.com/abc' }),
      );
    await service.createMeeting(meeting);
    const body = JSON.parse(
      (fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string,
    );
    expect(body.attendees).toEqual([
      { email: 'rina@mail.com' },
      { email: 'admin@mamvir.id', responseStatus: 'accepted' },
    ]);
  });

  it('Google gagal: sesi tetap jalan tanpa link', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    fetchMock
      .mockResolvedValueOnce(json({ access_token: 'at', expires_in: 3600 }))
      .mockResolvedValueOnce(json({ error: 'forbidden' }, 403));
    expect(await service.createMeeting(meeting)).toBeNull();
  });
});
