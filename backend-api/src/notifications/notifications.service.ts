import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { RoleName } from '../roles/role-name.enum.js';
import { User } from '../users/user.entity.js';
import { NotificationType } from './notification-type.enum.js';
import { Notification } from './notification.entity.js';
import { TelegramService } from './telegram.service.js';

export type NotificationInput = {
  type: NotificationType;
  title: string;
  body: string;
  orderId?: string | null;
};

/**
 * Tidak diteruskan ke Telegram: pesanan yang belum dibayar. Admin baru diberi tahu di Telegram
 * saat pembayaran masuk; pesanan baru tetap terlihat di notifikasi dashboard.
 */
const TELEGRAM_SKIPPED: NotificationType[] = [NotificationType.OrderCreated];

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notifications: Repository<Notification>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly telegram: TelegramService,
  ) {}

  /**
   * Kirim notifikasi ke beberapa user. Gagal membuat notifikasi tidak boleh
   * menggagalkan aksi utama (memesan, mengirim pesan), jadi hanya dicatat di log.
   */
  async notify(userIds: string[], input: NotificationInput) {
    const unique = [...new Set(userIds)];
    if (unique.length === 0) return;
    try {
      await this.notifications.insert(
        unique.map((userId) => ({
          userId,
          type: input.type,
          title: input.title.slice(0, 150),
          body: input.body.slice(0, 500),
          orderId: input.orderId ?? null,
        })),
      );
    } catch (error) {
      this.logger.error('Gagal membuat notifikasi', error);
    }
  }

  /**
   * Semua admin, kecuali yang memicu kejadian. Juga diteruskan ke grup Telegram admin,
   * kecuali kejadiannya dipicu admin sendiri atau termasuk TELEGRAM_SKIPPED.
   */
  async notifyAdmins(input: NotificationInput, exceptUserId?: string) {
    const admins = await this.users
      .find({ where: { role: { name: RoleName.Admin } }, select: { id: true } })
      .catch((error: unknown) => {
        this.logger.error('Gagal mengambil daftar admin', error);
        return [];
      });
    const adminIds = admins.map((admin) => admin.id);
    await this.notify(
      adminIds.filter((id) => id !== exceptUserId),
      input,
    );
    // dikirim di latar agar tidak memperlambat aksi user
    if (
      !TELEGRAM_SKIPPED.includes(input.type) &&
      (!exceptUserId || !adminIds.includes(exceptUserId))
    ) {
      void this.telegram.send(input);
    }
  }

  async list(
    userId: string,
    options: { page: number; limit: number; unread?: boolean },
  ) {
    const [rows, total] = await this.notifications.findAndCount({
      where: { userId, ...(options.unread ? { readAt: IsNull() } : {}) },
      relations: { order: true },
      order: { createdAt: 'DESC', id: 'ASC' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    });
    return {
      data: rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        orderId: n.orderId,
        orderCode: n.order?.code ?? null,
        read: n.readAt !== null,
        createdAt: n.createdAt.toISOString(),
      })),
      meta: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.ceil(total / options.limit),
      },
    };
  }

  async counts(userId: string) {
    const [total, unread] = await Promise.all([
      this.notifications.countBy({ userId }),
      this.notifications.countBy({ userId, readAt: IsNull() }),
    ]);
    return { total, unread };
  }

  /** Tandai dibaca; notifikasi milik orang lain dianggap tidak ada. */
  async markRead(userId: string, id: string) {
    const result = await this.notifications.update(
      { id, userId, readAt: IsNull() },
      { readAt: new Date() },
    );
    if (
      !result.affected &&
      !(await this.notifications.existsBy({ id, userId }))
    ) {
      throw new NotFoundException('Notifikasi tidak ditemukan');
    }
  }

  async markAllRead(userId: string) {
    await this.notifications.update(
      { userId, readAt: IsNull() },
      { readAt: new Date() },
    );
  }

  /** Pesan atau file baru di diskusi: user mengirim ke admin, admin mengirim ke user pemesan. */
  async notifyDiscussion(params: {
    orderId: string;
    ownerId: string;
    sender: User;
    preview: string;
  }) {
    const fromAdmin = params.sender.role.name === RoleName.Admin;
    const input: NotificationInput = {
      type: NotificationType.Message,
      title: fromAdmin
        ? 'Pesan baru dari Admin Mamvir'
        : `Pesan baru dari ${params.sender.name}`,
      body: params.preview,
      orderId: params.orderId,
    };
    if (fromAdmin) await this.notify([params.ownerId], input);
    else await this.notifyAdmins(input, params.sender.id);
  }
}
