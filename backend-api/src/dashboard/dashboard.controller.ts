import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /** Admin: ringkasan semua pesanan dan tagihan. Mahasiswa: hanya miliknya. */
  @Get()
  @Can.Anyone()
  get(@CurrentUser() user: User) {
    return this.dashboardService.get(user);
  }
}
