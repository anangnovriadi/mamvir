import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { SchedulesPolicy } from '../schedules.policy.js';
import { GoogleCalendarService } from './google-calendar.service.js';

/** Status integrasi Google Meet; akunnya diatur di server lewat .env. */
@Controller('google')
export class GoogleController {
  constructor(private readonly google: GoogleCalendarService) {}

  @Get('status')
  @Can(SchedulesPolicy, 'manage')
  status() {
    return { connected: this.google.connected };
  }
}
