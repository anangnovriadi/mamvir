import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { usesInstallment, WORK_STARTED } from '../invoices/invoice-payments.js';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RoleName } from '../roles/role-name.enum.js';
import { ServiceItem } from '../service-items/service-item.entity.js';
import type { User } from '../users/user.entity.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { ListOrdersQueryDto } from './dto/list-orders-query.dto.js';
import {
  OrderMessageResponseDto,
  OrderResponseDto,
  PaginatedOrdersDto,
} from './dto/order-response.dto.js';
import { OrderStatus } from './order-status.enum.js';
import { OrdersRepository } from './orders.repository.js';

const STATUS_TEXT: Record<OrderStatus, string> = {
  [OrderStatus.Pending]: 'Menunggu Konfirmasi',
  [OrderStatus.InProgress]: 'Berjalan',
  [OrderStatus.Completed]: 'Selesai',
  [OrderStatus.Cancelled]: 'Dibatalkan',
};

const STATUS_MESSAGE: Record<OrderStatus, (service: string) => string> = {
  [OrderStatus.Pending]: (service) =>
    `${service} kembali menunggu konfirmasi admin.`,
  [OrderStatus.InProgress]: (service) =>
    `${service} mulai dikerjakan bersama mentor.`,
  [OrderStatus.Completed]: (service) =>
    `${service} sudah selesai. Terima kasih! Bagikan pengalaman Anda lewat ulasan.`,
  [OrderStatus.Cancelled]: (service) => `${service} dibatalkan.`,
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly orders: OrdersRepository,
    @InjectRepository(ServiceItem)
    private readonly services: Repository<ServiceItem>,
    private readonly notifications: NotificationsService,
  ) {}

  /** Admin melihat semua pesanan; mahasiswa hanya miliknya. */
  private scope(user: User) {
    return user.role.name === RoleName.Admin ? {} : { userId: user.id };
  }

  private async findVisible(user: User, id: string) {
    const order = await this.orders.findOne(id, this.scope(user));
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    return order;
  }

  /** Layanan yang sedang menunggu pembayaran, agar form pesan bisa menandainya. */
  async unpaidServices(user: User) {
    const rows = await this.orders.findUnpaid(user.id);
    return rows.map((order) => ({
      serviceId: order.serviceId,
      orderId: order.id,
      code: order.code,
    }));
  }

  async create(user: User, { serviceId, notes }: CreateOrderDto) {
    const service = await this.services.findOneBy({
      id: serviceId,
      isActive: true,
    });
    if (!service) throw new BadRequestException('Layanan tidak tersedia');
    // satu layanan tidak bisa dipesan lagi selama pesanan sebelumnya belum dibayar
    const [unpaid] = await this.orders.findUnpaid(user.id, serviceId);
    if (unpaid) {
      throw new ConflictException(
        `Anda masih punya pesanan ${service.name} (${unpaid.code}) yang belum dibayar. Selesaikan pembayarannya dulu sebelum memesan lagi.`,
      );
    }
    const order = await this.orders.create({
      userId: user.id,
      serviceId,
      notes: notes ?? null,
      amount: service.price,
      installment: usesInstallment(service.category),
    });
    await this.notifications.notifyAdmins({
      type: NotificationType.OrderCreated,
      title: `Pesanan baru dari ${user.name}`,
      body: `${service.name} menunggu konfirmasi.`,
      orderId: order.id,
    });
    return OrderResponseDto.from(order);
  }

  async list(
    user: User,
    query: ListOrdersQueryDto,
  ): Promise<PaginatedOrdersDto> {
    const { page, limit, status, search, sortBy, order } = query;
    const [rows, total] = await this.orders.findPage({
      page,
      limit,
      status,
      search,
      sortBy,
      order,
      ...this.scope(user),
    });
    return {
      data: rows.map((order) => OrderResponseDto.from(order)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async get(user: User, id: string) {
    return OrderResponseDto.from(await this.findVisible(user, id));
  }

  async updateStatus(id: string, status: OrderStatus) {
    if (!(await this.orders.updateStatus(id, status))) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    const order = (await this.orders.findOne(id))!;
    await this.notifications.notify([order.userId], {
      type: NotificationType.OrderStatus,
      title: `Status pesanan: ${STATUS_TEXT[status]}`,
      body: STATUS_MESSAGE[status](order.service.name),
      orderId: order.id,
    });
    return OrderResponseDto.from(order);
  }

  /** Progres pengerjaan: langkah kerja dari menu Tugas, untuk pemilik pesanan dan admin. */
  async progress(user: User, orderId: string) {
    await this.findVisible(user, orderId);
    const tasks = await this.orders.tasksFor(orderId);
    return tasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      dueDate: task.dueDate,
      completedAt: task.completedAt?.toISOString() ?? null,
    }));
  }

  async listMessages(user: User, orderId: string) {
    await this.findVisible(user, orderId);
    const messages = await this.orders.listMessages(orderId);
    return messages.map((message) => OrderMessageResponseDto.from(message));
  }

  async addMessage(user: User, orderId: string, { body }: CreateMessageDto) {
    const order = await this.findVisible(user, orderId);
    if (order.status === OrderStatus.Cancelled) {
      throw new BadRequestException(
        'Pesanan sudah dibatalkan, diskusi ditutup',
      );
    }
    // diskusi dibuka setelah tagihan dibayar (penuh atau Pembayaran Awal)
    if (!order.invoice || !WORK_STARTED.includes(order.invoice.status)) {
      throw new BadRequestException(
        'Diskusi dibuka setelah tagihan pesanan ini dibayar',
      );
    }
    const message = await this.orders.addMessage({
      orderId,
      senderId: user.id,
      body,
    });
    await this.notifications.notifyDiscussion({
      orderId,
      ownerId: order.userId,
      sender: user,
      preview: body,
    });
    return OrderMessageResponseDto.from(message);
  }
}
