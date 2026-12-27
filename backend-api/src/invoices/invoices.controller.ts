import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto.js';
import { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
import { InvoicesPolicy } from './invoices.policy.js';
import { InvoicesService } from './invoices.service.js';

/** Tagihan semua pesanan, khusus admin. Mahasiswa melihat tagihannya di detail pesanan. */
@Controller('invoices')
@Can(InvoicesPolicy, 'manage')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get()
  list(@Query() query: ListInvoicesQueryDto) {
    return this.invoicesService.list(query);
  }

  @Get('summary')
  summary() {
    return this.invoicesService.summary();
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateInvoiceDto,
  ) {
    return this.invoicesService.update(id, body);
  }
}
