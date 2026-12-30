import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { googleConfig } from '../../config/google.config.js';
import type { Schedule } from '../schedule.entity.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const EVENTS_URL =
  'https://www.googleapis.com/calendar/v3/calendars/primary/events';

/** Sesi yang sudah dimuat bersama pesanan, layanan, dan user-nya. */
type MeetingSource = Pick<
  Schedule,
  'id' | 'title' | 'startsAt' | 'durationMinutes' | 'notes'
> & {
  order: { code: string; service: { name: string }; user: { email: string } };
};

/**
 * Membuat acara Google Calendar dengan link Google Meet di akun Google mentor.
 * Akunnya diatur di server lewat GOOGLE_REFRESH_TOKEN (lihat scripts/google-token.mjs).
 */
@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);
  private accessToken: { value: string; expiresAt: number } | null = null;

  constructor(
    @Inject(googleConfig.KEY)
    private readonly config: ConfigType<typeof googleConfig>,
  ) {}

  /** Link Meet dibuat otomatis bila client dan refresh token sudah diisi. */
  get connected() {
    return Boolean(
      this.config.clientId &&
      this.config.clientSecret &&
      this.config.refreshToken,
    );
  }

  private async token() {
    if (this.accessToken && this.accessToken.expiresAt > Date.now()) {
      return this.accessToken.value;
    }
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        refresh_token: this.config.refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    const data = (await response.json()) as TokenResponse;
    if (!response.ok || !data.access_token) {
      throw new Error(
        `Google menolak refresh token: ${data.error_description ?? data.error ?? response.status}`,
      );
    }
    this.accessToken = {
      value: data.access_token,
      expiresAt: Date.now() + ((data.expires_in ?? 3600) - 60) * 1000,
    };
    return data.access_token;
  }

  private async calendar<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T | null> {
    const response = await fetch(`${EVENTS_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await this.token()}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // acara yang sudah dihapus di Calendar dianggap beres
    if (method === 'DELETE' && [404, 410].includes(response.status))
      return null;
    if (!response.ok) {
      throw new Error(
        `Google Calendar ${response.status}: ${await response.text()}`,
      );
    }
    return response.status === 204 ? null : ((await response.json()) as T);
  }

  // ---- acara Calendar ----------------------------------------------------

  private eventBody(schedule: MeetingSource) {
    const end = new Date(
      schedule.startsAt.getTime() + schedule.durationMinutes * 60_000,
    );
    return {
      summary: `${schedule.title} - Mamvir`,
      description: [
        `${schedule.order.service.name} (${schedule.order.code})`,
        schedule.notes,
      ]
        .filter(Boolean)
        .join('\n\n'),
      start: { dateTime: schedule.startsAt.toISOString() },
      end: { dateTime: end.toISOString() },
    };
  }

  /** User pemesan, ditambah email tim dari GOOGLE_INVITE_EMAILS yang otomatis menerima (tanpa duplikat). */
  private attendees(userEmail: string) {
    const user = userEmail.toLowerCase();
    const team = this.config.inviteEmails.filter((email) => email !== user);
    return [
      { email: user },
      // email tim Mamvir langsung tercatat hadir, tidak perlu menjawab undangan
      ...team.map((email) => ({ email, responseStatus: 'accepted' })),
    ];
  }

  /** Buat acara dengan Google Meet; user diundang lewat email. Null jika gagal. */
  async createMeeting(
    schedule: MeetingSource,
  ): Promise<{ eventId: string; meetLink: string } | null> {
    try {
      const event = await this.calendar<CalendarEvent>(
        'POST',
        '?conferenceDataVersion=1&sendUpdates=all',
        {
          ...this.eventBody(schedule),
          attendees: this.attendees(schedule.order.user.email),
          conferenceData: {
            createRequest: {
              requestId: schedule.id,
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        },
      );
      const meetLink =
        event?.hangoutLink ??
        event?.conferenceData?.entryPoints?.find(
          (entry) => entry.entryPointType === 'video',
        )?.uri;
      if (!event?.id || !meetLink) return null;
      return { eventId: event.id, meetLink };
    } catch (error) {
      this.logger.warn(`Gagal membuat link Meet: ${String(error)}`);
      return null;
    }
  }

  /** Samakan judul dan waktu acara setelah sesi diubah atau dipindah. */
  async updateMeeting(eventId: string, schedule: MeetingSource) {
    try {
      await this.calendar(
        'PATCH',
        `/${encodeURIComponent(eventId)}?sendUpdates=all`,
        this.eventBody(schedule),
      );
    } catch (error) {
      this.logger.warn(`Gagal memperbarui acara Calendar: ${String(error)}`);
    }
  }

  async deleteMeeting(eventId: string) {
    try {
      await this.calendar(
        'DELETE',
        `/${encodeURIComponent(eventId)}?sendUpdates=all`,
      );
    } catch (error) {
      this.logger.warn(`Gagal menghapus acara Calendar: ${String(error)}`);
    }
  }
}

type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

type CalendarEvent = {
  id: string;
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType: string; uri: string }[] };
};
