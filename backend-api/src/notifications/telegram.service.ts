import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { telegramConfig } from '../config/telegram.config.js';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { NotificationType } from './notification-type.enum.js';
import type { NotificationInput } from './notifications.service.js';

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const rupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

/** Ikon pembuka pesan per jenis kejadian, agar mudah dikenali sekilas. */
const ICONS: Record<NotificationType, string> = {
  [NotificationType.OrderCreated]: '🛒',
  [NotificationType.Message]: '💬',
  [NotificationType.OrderStatus]: '📦',
  [NotificationType.InvoicePaid]: '💰',
  [NotificationType.Schedule]: '📅',
  [NotificationType.PaymentConfirmation]: '💳',
  [NotificationType.Review]: '⭐',
  [NotificationType.Deliverable]: '📎',
  [NotificationType.FilesExpiring]: '🗂',
};

const INVOICE_STATUS: Record<InvoiceStatus, string> = {
  [InvoiceStatus.Unpaid]: 'Belum Bayar',
  [InvoiceStatus.Partial]: 'Dibayar 50%',
  [InvoiceStatus.Paid]: 'Lunas',
  [InvoiceStatus.Void]: 'Dibatalkan',
};

type Button = { text: string; url: string };

/** Teruskan notifikasi admin ke grup Telegram, agar tidak terlewat saat dashboard tidak dibuka. */
@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(
    @Inject(telegramConfig.KEY)
    private readonly config: ConfigType<typeof telegramConfig>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
  ) {}

  get enabled() {
    return Boolean(this.config.botToken && this.config.chatId);
  }

  /** Gagal mengirim tidak menggagalkan aksi utama, hanya dicatat di log. */
  async send(input: NotificationInput) {
    if (!this.enabled) return;
    try {
      const order = input.orderId
        ? await this.orders.findOne({
            where: { id: input.orderId },
            relations: { user: true, service: true, invoice: true },
          })
        : null;
      const links = this.links(input, order);
      const response = await fetch(
        `https://api.telegram.org/bot${this.config.botToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            chat_id: this.config.chatId,
            text: this.message(input, order, links),
            parse_mode: 'HTML',
            link_preview_options: { is_disabled: true },
            ...(this.isPublic
              ? {
                  reply_markup: {
                    inline_keyboard: [links],
                  },
                }
              : {}),
          }),
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) {
        this.logger.error(
          `Telegram menolak notifikasi: ${response.status} ${await response.text()}`,
        );
      }
    } catch (error) {
      this.logger.error('Gagal mengirim notifikasi Telegram', error);
    }
  }

  /** Telegram menolak tombol ke alamat lokal; tombol hanya dipakai bila dashboard sudah https. */
  private get isPublic() {
    return this.config.adminUrl.startsWith('https://');
  }

  /** Tujuan tautan: pesanan, ditambah halaman terkait jenis kejadiannya. */
  private links(input: NotificationInput, order: Order | null): Button[] {
    // Telegram membuang tautan ke "localhost", tetapi menerima 127.0.0.1 (alamat yang sama)
    const base = this.config.adminUrl.replace('//localhost', '//127.0.0.1');
    const links: Button[] = [];
    if (order) {
      links.push({ text: 'Buka Pesanan', url: `${base}/orders/${order.id}` });
    }
    if (input.type === NotificationType.InvoicePaid && order?.invoice) {
      links.push({
        text: 'Lihat Tagihan',
        url: `${base}/invoices?search=${encodeURIComponent(order.invoice.code)}`,
      });
    } else if (input.type === NotificationType.Schedule) {
      links.push({ text: 'Lihat Jadwal', url: `${base}/schedules` });
    } else if (input.type === NotificationType.Review) {
      links.push({ text: 'Lihat Ulasan', url: `${base}/reviews` });
    }
    return links.length ? links : [{ text: 'Buka Dashboard', url: base }];
  }

  private message(
    input: NotificationInput,
    order: Order | null,
    links: Button[],
  ) {
    const lines = [
      `${ICONS[input.type] ?? '🔔'} <b>${escape(input.title)}</b>`,
      escape(input.body),
    ];
    if (order) {
      lines.push(
        '',
        `<b>Pesanan:</b> <code>${escape(order.code)}</code>`,
        `<b>Layanan:</b> ${escape(order.service.name)}`,
        `<b>User:</b> ${escape(order.user.name)}`,
        `<b>Email:</b> ${escape(order.user.email)}`,
      );
      if (order.invoice) {
        lines.push(
          `<b>Tagihan:</b> ${rupiah(order.invoice.amount)} (${INVOICE_STATUS[order.invoice.status]})`,
        );
      }
    }
    // tautan yang bisa diklik; di dashboard https juga tampil sebagai tombol
    lines.push(
      '',
      ...links.map(
        (link) => `🔗 <a href="${escape(link.url)}">${link.text}</a>`,
      ),
    );
    return lines.join('\n');
  }
}
