import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { Response } from 'express';
import type { User } from '../users/user.entity.js';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto.js';
import { InvoicesService } from './invoices.service.js';

/** Tagihan Saya untuk user, dan kwitansi PDF (pemilik atau admin). */
@Controller('invoices')
export class MyInvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get('mine')
  @Can.Anyone()
  list(@CurrentUser() user: User, @Query() query: ListInvoicesQueryDto) {
    return this.invoicesService.listMine(user, query);
  }

  @Get('mine/counts')
  @Can.Anyone()
  counts(@CurrentUser() user: User) {
    return this.invoicesService.countsMine(user);
  }

  @Get(':id/receipt')
  @Can.Anyone()
  async receipt(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { fileName, pdf } = await this.invoicesService.receipt(user, id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
    return new StreamableFile(pdf);
  }
}
