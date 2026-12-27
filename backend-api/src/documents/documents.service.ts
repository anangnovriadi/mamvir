import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrderMessageResponseDto } from '../orders/dto/order-response.dto.js';
import { OrderMessage } from '../orders/order-message.entity.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import {
  ALLOWED_EXTENSIONS_LABEL,
  MAX_DOCUMENT_SIZE,
  isAllowedDocument,
} from './document-rules.js';
import { DocumentSource } from './document-source.enum.js';
import { DocumentStorage } from './document-storage.service.js';
import { Document } from './document.entity.js';
import { DocumentsRepository } from './documents.repository.js';
import {
  DocumentFileDto,
  DocumentResponseDto,
} from './dto/document-response.dto.js';
import { ListDocumentsQueryDto } from './dto/list-documents-query.dto.js';

export type UploadedDocument = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class DocumentsService {
  constructor(
    private readonly documents: DocumentsRepository,
    private readonly storage: DocumentStorage,
    private readonly dataSource: DataSource,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly notifications: NotificationsService,
  ) {}

  /** Pesanan yang boleh diakses: admin semua, user hanya miliknya (selain itu 404). */
  private async visibleOrder(user: User, orderId: string) {
    const order = await this.orders.findOneBy(
      user.role.name === RoleName.Admin
        ? { id: orderId }
        : { id: orderId, userId: user.id },
    );
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    return order;
  }

  async upload(
    user: User,
    orderId: string,
    source: DocumentSource,
    file?: UploadedDocument,
    /** Pesan yang ikut dengan file di diskusi. */
    body = '',
  ) {
    if (!file) throw new BadRequestException('Pilih file yang akan diunggah');
    if (file.size > MAX_DOCUMENT_SIZE) {
      throw new BadRequestException('Ukuran file maksimal 10 MB');
    }
    if (!isAllowedDocument(file.originalname)) {
      throw new BadRequestException(
        `Jenis file tidak didukung. Gunakan ${ALLOWED_EXTENSIONS_LABEL}`,
      );
    }
    const order = await this.visibleOrder(user, orderId);
    if (order.status === OrderStatus.Cancelled) {
      throw new BadRequestException('Pesanan sudah dibatalkan');
    }
    if (source === DocumentSource.OrderAttachment && order.userId !== user.id) {
      throw new ForbiddenException('Lampiran pesanan hanya dari user pemesan');
    }

    // nama file dari browser bisa ber-encoding latin1; pulihkan ke UTF-8
    const originalName = Buffer.from(file.originalname, 'latin1')
      .toString('utf8')
      .slice(0, 255);
    const storedName = await this.storage.save(file.buffer, originalName);

    try {
      const { documentId, messageId } = await this.dataSource.transaction(
        async (manager) => {
          let messageId: string | null = null;
          if (source === DocumentSource.Discussion) {
            // file di diskusi tampil sebagai pesan dengan lampiran
            const message = await manager
              .getRepository(OrderMessage)
              .save(
                manager
                  .getRepository(OrderMessage)
                  .create({ orderId, senderId: user.id, body }),
              );
            messageId = message.id;
          }
          const document = await manager.getRepository(Document).save(
            manager.getRepository(Document).create({
              orderId,
              uploaderId: user.id,
              messageId,
              source,
              originalName,
              storedName,
              mimeType:
                file.mimetype.slice(0, 150) || 'application/octet-stream',
              size: file.size,
            }),
          );
          return { documentId: document.id, messageId };
        },
      );

      const document = (await this.documents.findOne(documentId))!;
      if (messageId) {
        await this.notifications.notifyDiscussion({
          orderId,
          ownerId: order.userId,
          sender: user,
          preview: body
            ? `${body} (file: ${originalName})`
            : `Mengirim file ${originalName}`,
        });
      }
      if (!messageId)
        return { document: DocumentFileDto.from(document), message: null };
      const message = await this.dataSource
        .getRepository(OrderMessage)
        .findOneOrFail({
          where: { id: messageId },
          relations: { sender: { role: true }, attachments: true },
        });
      return {
        document: DocumentFileDto.from(document),
        message: OrderMessageResponseDto.from(message),
      };
    } catch (error) {
      // database gagal: jangan tinggalkan file yatim di disk
      await this.storage.remove(storedName);
      throw error;
    }
  }

  /** Lampiran satu pesanan, untuk panel detail pesanan. */
  async listForOrder(user: User, orderId: string) {
    await this.visibleOrder(user, orderId);
    const documents = await this.dataSource.getRepository(Document).find({
      where: { orderId },
      order: { createdAt: 'DESC' },
    });
    return documents.map((document) => ({
      id: document.id,
      name: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      source: document.source,
      createdAt: document.createdAt.toISOString(),
    }));
  }

  async list({
    page,
    limit,
    source,
    search,
    sortBy,
    order,
  }: ListDocumentsQueryDto) {
    const [rows, total] = await this.documents.findPage({
      page,
      limit,
      source,
      search,
      sortBy,
      order,
    });
    return {
      data: rows.map((document) => DocumentResponseDto.from(document)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  summary() {
    return this.documents.summary();
  }

  /** Unduh: admin semua file, user hanya file dari pesanannya. */
  async download(user: User, id: string) {
    const document = await this.documents.findOne(id);
    if (
      !document ||
      (user.role.name !== RoleName.Admin && document.order.userId !== user.id)
    ) {
      throw new NotFoundException('File tidak ditemukan');
    }
    return { document, stream: this.storage.read(document.storedName) };
  }
}
