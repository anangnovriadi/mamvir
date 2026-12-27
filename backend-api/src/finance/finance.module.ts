import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from '../invoices/invoice.entity.js';
import { FinanceEntry } from './finance-entry.entity.js';
import { FinanceController } from './finance.controller.js';
import { FinancePolicy } from './finance.policy.js';
import { FinanceRepository } from './finance.repository.js';
import { FinanceService } from './finance.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([FinanceEntry, Invoice])],
  controllers: [FinanceController],
  providers: [FinanceRepository, FinanceService, FinancePolicy],
})
export class FinanceModule {}
