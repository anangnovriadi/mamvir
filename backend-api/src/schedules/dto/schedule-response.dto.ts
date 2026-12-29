import { ScheduleMode, ScheduleStatus } from '../schedule.enums.js';
import type {
  RescheduleRequest,
  RescheduleStatus,
} from '../reschedule-request.entity.js';
import type { Schedule } from '../schedule.entity.js';

export class ScheduleResponseDto {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  mode: ScheduleMode;
  location: string | null;
  notes: string | null;
  status: ScheduleStatus;
  order: { id: string; code: string; serviceName: string };
  customer: { id: string; name: string };
  /** Permintaan ganti jadwal terbaru dari user, jika ada. */
  reschedule: {
    id: string;
    status: RescheduleStatus;
    proposedStartsAt: string;
    reason: string | null;
    responseNote: string | null;
    createdAt: string;
  } | null;

  static from(
    schedule: Schedule,
    request?: RescheduleRequest,
  ): ScheduleResponseDto {
    const ends = new Date(
      schedule.startsAt.getTime() + schedule.durationMinutes * 60_000,
    );
    return {
      id: schedule.id,
      title: schedule.title,
      startsAt: schedule.startsAt.toISOString(),
      endsAt: ends.toISOString(),
      durationMinutes: schedule.durationMinutes,
      mode: schedule.mode,
      location: schedule.location,
      notes: schedule.notes,
      status: schedule.status,
      order: {
        id: schedule.order.id,
        code: schedule.order.code,
        serviceName: schedule.order.service.name,
      },
      customer: { id: schedule.order.user.id, name: schedule.order.user.name },
      reschedule: request
        ? {
            id: request.id,
            status: request.status,
            proposedStartsAt: request.proposedStartsAt.toISOString(),
            reason: request.reason,
            responseNote: request.responseNote,
            createdAt: request.createdAt.toISOString(),
          }
        : null,
    };
  }
}
