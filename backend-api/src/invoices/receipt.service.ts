import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import PDFDocument from 'pdfkit';
import { Repository } from 'typeorm';
import { methodLabel } from '../payments/midtrans-methods.js';
import {
  PaymentTransaction,
  TransactionStatus,
} from '../payments/payment-transaction.entity.js';
import { type PaymentStage, receivedParts } from './invoice-payments.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import type { Invoice } from './invoice.entity.js';

const rupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;
/** Tanggal WIB, mis. 29 Des 2026, 08.45 WIB; tanpa jam untuk tanggal terbit. */
const wib = (date: Date, withTime = true) => {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...options })
      .format(date)
      .replace(':', '.');
  const day = part({
    day: 'numeric',
    month: withTime ? 'short' : 'long',
    year: 'numeric',
  });
  return withTime
    ? `${day}, ${part({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} WIB`
    : day;
};

const STAGE_LABEL: Record<PaymentStage, string> = {
  full: 'Pembayaran',
  initial: 'Pembayaran Awal (50%)',
  final: 'Pembayaran Akhir',
};

// warna netral dashboard, aksen ungu merek Mamvir
const INK = '#0f172a';
const MUTED = '#64748b';
const LINE = '#e2e8f0';
const SOFT = '#f8fafc';
const BRAND = '#7c3aed';
const GREEN = '#059669';
const SKY = '#0284c7';

/** Logo resmi (sama dengan landing page), dari backend-api/assets. */
const LOGO = join(import.meta.dirname, '..', '..', 'assets', 'mamvir-logo.png');
/** WhatsApp admin, sama dengan tombol WhatsApp di landing page. */
const CONTACT = '+62 858-1620-3961';

/** Kwitansi PDF untuk uang yang sudah diterima dari satu tagihan (per tahap pembayaran). */
@Injectable()
export class ReceiptService {
  constructor(
    @InjectRepository(PaymentTransaction)
    private readonly transactions: Repository<PaymentTransaction>,
  ) {}

  async generate(invoice: Invoice): Promise<Buffer> {
    const paid = await this.transactions.find({
      where: { invoiceId: invoice.id, status: TransactionStatus.Paid },
      order: { paidAt: 'ASC' },
    });
    const parts = receivedParts(invoice).map((part) => {
      const transaction = paid.find((row) => row.stage === part.stage);
      return {
        ...part,
        method: methodLabel(
          transaction?.paymentCode ?? invoice.paymentMethod ?? null,
        ),
      };
    });
    const received = parts.reduce((sum, part) => sum + part.amount, 0);
    const remaining = invoice.amount - received;
    const { order } = invoice;

    const doc = new PDFDocument({
      size: 'A4',
      margin: 56,
      info: { Title: `Kwitansi ${invoice.code}`, Author: 'Mamvir' },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    const done = new Promise<Buffer>((resolve) =>
      doc.on('end', () => resolve(Buffer.concat(chunks))),
    );

    const left = doc.page.margins.left;
    const width = doc.page.width - left - doc.page.margins.right;
    const right = left + width;
    const lunas = invoice.status === InvoiceStatus.Paid;
    const statusColor = lunas ? GREEN : SKY;

    // garis warna merek di paling atas
    doc.rect(0, 0, doc.page.width, 6).fill(BRAND);

    // kepala: logo resmi dan judul
    doc.image(LOGO, left, 52, { height: 26 });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(MUTED)
      .text('Bimbingan Skripsi Psikologi', left, 86);
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor(INK)
      .text('Kwitansi Pembayaran', left, 52, { width, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(MUTED)
      .text(`No. ${invoice.code}`, left, 74, { width, align: 'right' })
      .text(`Diterbitkan ${wib(new Date(), false)}`, left, 87, {
        width,
        align: 'right',
      });

    // pihak dan pesanan dalam satu kotak
    const boxY = 122;
    doc.roundedRect(left, boxY, width, 74, 6).fill(SOFT);
    const field = (label: string, value: string, sub: string, x: number) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(MUTED)
        .text(label, x, boxY + 14, { characterSpacing: 0.6 });
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor(INK)
        .text(value, x, boxY + 28, { width: width / 2 - 32, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(MUTED)
        .text(sub, x, boxY + 45, { width: width / 2 - 32, lineBreak: false });
    };
    field('DITERIMA DARI', order.user.name, order.user.email, left + 16);
    field(
      'UNTUK PEMBAYARAN',
      order.service.name,
      `Pesanan ${order.code}`,
      left + width / 2 + 8,
    );

    // rincian pembayaran per tahap
    let y = boxY + 100;
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor(INK)
      .text('Rincian Pembayaran', left, y);
    y += 20;
    const cols = [
      { label: 'TAHAP', x: left, w: 150 },
      { label: 'TANGGAL', x: left + 150, w: 140 },
      { label: 'METODE', x: left + 290, w: 120 },
      { label: 'NOMINAL', x: right - 110, w: 110, align: 'right' as const },
    ];
    for (const col of cols) {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(MUTED)
        .text(col.label, col.x, y, {
          width: col.w,
          align: col.align ?? 'left',
          characterSpacing: 0.6,
        });
    }
    y += 16;
    doc
      .moveTo(left, y)
      .lineTo(right, y)
      .lineWidth(1)
      .strokeColor(LINE)
      .stroke();
    for (const part of parts) {
      const values = [
        STAGE_LABEL[part.stage],
        wib(part.at),
        part.method ?? '-',
        rupiah(part.amount),
      ];
      cols.forEach((col, index) => {
        doc
          .font(index === 3 ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(9.5)
          .fillColor(index === 1 || index === 2 ? MUTED : INK)
          .text(values[index], col.x, y + 12, {
            width: col.w,
            align: col.align ?? 'left',
          });
      });
      y += 36;
      doc.moveTo(left, y).lineTo(right, y).strokeColor(LINE).stroke();
    }

    // status dan ringkasan
    y += 20;
    const summaryTop = y;
    const summary = (label: string, value: string, bold = false) => {
      doc
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(bold ? 12 : 9.5)
        .fillColor(bold ? INK : MUTED)
        .text(label, right - 240, y, { width: 130 })
        .text(value, right - 120, y, { width: 120, align: 'right' });
      y += bold ? 24 : 18;
    };
    summary('Total tagihan', rupiah(invoice.amount));
    if (remaining > 0) summary('Sisa Pembayaran Akhir', rupiah(remaining));
    doc
      .moveTo(right - 240, y - 4)
      .lineTo(right, y - 4)
      .strokeColor(LINE)
      .stroke();
    y += 4;
    summary('Total diterima', rupiah(received), true);

    // cap status di kiri, sejajar ringkasan
    const badge = lunas ? 'LUNAS' : 'DIBAYAR 50%';
    doc
      .roundedRect(left, summaryTop - 2, 120, 34, 6)
      .fillAndStroke(lunas ? '#ecfdf5' : '#f0f9ff', statusColor);
    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(statusColor)
      .text(badge, left, summaryTop + 9, {
        width: 120,
        align: 'center',
        characterSpacing: 1,
      });

    // kaki halaman
    const footY = doc.page.height - 92;
    doc.moveTo(left, footY).lineTo(right, footY).strokeColor(LINE).stroke();
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        'Kwitansi ini dibuat otomatis oleh sistem Mamvir dan sah tanpa tanda tangan.',
        left,
        footY + 12,
        { width, align: 'center' },
      )
      .text(`Pertanyaan pembayaran: WhatsApp ${CONTACT}`, left, footY + 25, {
        width,
        align: 'center',
      });

    doc.end();
    return done;
  }
}
