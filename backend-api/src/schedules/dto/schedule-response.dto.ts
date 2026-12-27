import { ScheduleMode, ScheduleStatus } from '../schedule.enums.js';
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

  static from(schedule: Schedule): ScheduleResponseDto {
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
    };
  }
}
