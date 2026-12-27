import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import {
  CreateFinanceEntryDto,
  UpdateFinanceEntryDto,
} from './dto/finance-entry-input.dto.js';
import {
  FinanceMonthQueryDto,
  ListTransactionsQueryDto,
} from './dto/finance-query.dto.js';
import { FinancePolicy } from './finance.policy.js';
import { FinanceService } from './finance.service.js';

/** Omset, pemasukan lain, pengeluaran, dan laba bersih. Khusus admin. */
@Controller('finance')
@Can(FinancePolicy, 'manage')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('summary')
  summary(@Query() { month }: FinanceMonthQueryDto) {
    return this.financeService.summary(month);
  }

  @Get('transactions')
  transactions(@Query() query: ListTransactionsQueryDto) {
    return this.financeService.transactions(query);
  }

  @Post('entries')
  create(@CurrentUser() user: User, @Body() body: CreateFinanceEntryDto) {
    return this.financeService.create(user, body);
  }

  @Patch('entries/:id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateFinanceEntryDto,
  ) {
    return this.financeService.update(id, body);
  }

  @Delete('entries/:id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.financeService.remove(id);
  }
}
