import { Logger } from '@nestjs/common';
import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import type { Order } from '../orders/order.entity.js';
import { NotificationType } from './notification-type.enum.js';
import { TelegramService } from './telegram.service.js';

const order = {
  id: 'o-1',
  code: 'MV-ABC123',
  service: { name: 'Proofreading' },
  user: { name: 'Rina <R>', email: 'rina@mail.com' },
  invoice: { code: 'INV-XYZ', amount: 50000, status: InvoiceStatus.Paid },
} as unknown as Order;

const paid = {
  type: NotificationType.InvoicePaid,
  title: 'Pembayaran dari Rina',
  body: 'MV-ABC123 - Proofreading sebesar Rp 50.000.',
  orderId: 'o-1',
};

describe('TelegramService', () => {
  const fetchMock = vi.fn();
  const orders = { findOne: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    orders.findOne.mockResolvedValue(order);
  });

  afterEach(() => vi.unstubAllGlobals());

  const service = (
    adminUrl = 'https://app.mamvir.id',
    botToken = 'bot-token',
  ) =>
    new TelegramService(
      { botToken, chatId: '-100', adminUrl },
      orders as never,
    );
  const sent = () =>
    JSON.parse(
      (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string,
    );

  it('tanpa token: tidak mengirim apa pun', async () => {
    await service('https://app.mamvir.id', '').send(paid);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('pesan berisi ikon, rincian pesanan yang di-escape, dan tombol pesanan serta tagihan', async () => {
    await service().send(paid);
    const body = sent();
    expect(body.text).toContain('💰 <b>Pembayaran dari Rina</b>');
    expect(body.text).toContain('<b>Pesanan:</b> <code>MV-ABC123</code>');
    expect(body.text).toContain('<b>Layanan:</b> Proofreading');
    expect(body.text).toContain('<b>User:</b> Rina &lt;R&gt;');
    expect(body.text).toContain('<b>Email:</b> rina@mail.com');
    expect(body.text).toContain('<b>Tagihan:</b> Rp 50.000 (Lunas)');
    expect(body.text).toContain(
      '🔗 <a href="https://app.mamvir.id/orders/o-1">Buka Pesanan</a>',
    );
    expect(body.reply_markup.inline_keyboard[0]).toEqual([
      { text: 'Buka Pesanan', url: 'https://app.mamvir.id/orders/o-1' },
      {
        text: 'Lihat Tagihan',
        url: 'https://app.mamvir.id/invoices?search=INV-XYZ',
      },
    ]);
  });

  it('dashboard lokal: tanpa tombol, tautan ke 127.0.0.1 karena Telegram membuang localhost', async () => {
    await service('http://localhost:5173').send(paid);
    const body = sent();
    expect(body.reply_markup).toBeUndefined();
    expect(body.text).toContain(
      '🔗 <a href="http://127.0.0.1:5173/orders/o-1">Buka Pesanan</a>',
    );
  });

  it('Telegram gagal: tidak melempar error', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    await expect(service().send(paid)).resolves.toBeUndefined();
  });
});
