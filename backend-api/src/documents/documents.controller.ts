import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { FileInterceptor } from '@nestjs/platform-express';
import type { User } from '../users/user.entity.js';
import { MAX_DOCUMENT_SIZE } from './document-rules.js';
import { FileTooLargeFilter } from './file-too-large.filter.js';
import {
  DocumentsService,
  type UploadedDocument,
} from './documents.service.js';
import { documentMimeType } from './document-rules.js';
import { ListDocumentsQueryDto } from './dto/list-documents-query.dto.js';
import { UploadDocumentDto } from './dto/upload-document.dto.js';

@Controller()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  /** Unggah file ke pesanan (multipart, field "file"). Pemilik pesanan atau admin. */
  @Post('orders/:orderId/documents')
  @Can.Anyone()
  // batas multer sedikit di atas batas aturan, agar pesan error tetap dari service
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_DOCUMENT_SIZE + 1024 } }),
  )
  @UseFilters(FileTooLargeFilter)
  upload(
    @CurrentUser() user: User,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() body: UploadDocumentDto,
    @UploadedFile() file?: UploadedDocument,
  ) {
    return this.documentsService.upload(
      user,
      orderId,
      body.source,
      file,
      body.body ?? '',
    );
  }

  @Get('orders/:orderId/documents')
  @Can.Anyone()
  listForOrder(
    @CurrentUser() user: User,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.documentsService.listForOrder(user, orderId);
  }

  /** Admin: semua dokumen. User: dokumen di pesanannya sendiri. */
  @Get('documents')
  @Can.Anyone()
  list(@CurrentUser() user: User, @Query() query: ListDocumentsQueryDto) {
    return this.documentsService.list(user, query);
  }

  @Get('documents/summary')
  @Can.Anyone()
  summary(@CurrentUser() user: User) {
    return this.documentsService.summary(user);
  }

  @Get('documents/:id/download')
  @Can.Anyone()
  async download(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const { document, stream } = await this.documentsService.download(user, id);
    return new StreamableFile(stream, {
      // dari ekstensi, agar file tidak pernah tampil sebagai HTML atau skrip
      type: documentMimeType(document.originalName),
      length: document.size,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
    });
  }
}
