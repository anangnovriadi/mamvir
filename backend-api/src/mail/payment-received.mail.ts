import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';
import { LOGO_ATTACHMENT, mailLayout } from './mail-layout.js';

export interface PaymentReceived {
  name: string;
  /** Mis. Pembayaran, Pembayaran Awal, Pembayaran Akhir. */
  stageLabel: string;
  serviceName: string;
  orderCode: string;
  invoiceCode: string;
  amount: string;
  paidAt: string;
  /** Langkah berikutnya untuk user setelah tahap ini dibayar. */
  nextStep: string;
  receipt: { fileName: string; pdf: Buffer };
}

/** Ikon centang berupa gambar: karakter centang tampil sebagai emoji yang berbeda di tiap aplikasi email. */
const CHECK_ATTACHMENT = {
  cid: 'check@mamvir.id',
  path: join(import.meta.dirname, '..', '..', 'assets', 'mail-check.png'),
};

/** Bukti pembayaran yang masuk lewat Midtrans, dengan kwitansi PDF terlampir. */
@Injectable()
export class PaymentReceivedMail implements Mailable<PaymentReceived> {
  render(data: PaymentReceived) {
    // garis tipis di antara baris rincian
    const line = 'border-bottom:1px solid #e2e8f0';
    const row = (label: string, value: string, last = false) => html`
      <tr>
        <td
          style="padding:10px 0;font-size:14px;line-height:22px;color:#64748b;${
            last ? '' : line
          }"
        >
          ${label}
        </td>
        <td
          align="right"
          style="padding:10px 0;font-size:14px;line-height:22px;color:#0f172a;${
            last ? '' : line
          }"
        >
          ${value}
        </td>
      </tr>
    `;
    return {
      subject: `${data.stageLabel} diterima - ${data.orderCode}`,
      html: mailLayout(html`
        <!-- ringkasan di tengah: ikon, judul, dan jumlah yang dibayar -->
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 28px"
        >
          <tr>
            <td align="center">
              <img
                src="cid:check@mamvir.id"
                alt=""
                width="64"
                height="64"
                style="display:block;width:64px;height:64px;margin:0 auto 16px;border:0"
              />
              <h1
                style="margin:0 0 4px;font-size:20px;line-height:28px;color:#0f172a"
              >
                ${data.stageLabel} Diterima
              </h1>
              <p
                style="margin:0;font-size:24px;line-height:32px;font-weight:bold;color:#0f172a"
              >
                ${data.amount}
              </p>
            </td>
          </tr>
        </table>
        <p
          style="margin:0 0 12px;font-size:15px;line-height:24px;color:#334155"
        >
          Halo ${data.name},
        </p>
        <p
          style="margin:0 0 20px;font-size:15px;line-height:24px;color:#334155"
        >
          ${data.stageLabel} Anda untuk ${data.serviceName} sudah kami terima.
          ${data.nextStep}
        </p>
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 20px;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0"
        >
          ${row('Kode pesanan', data.orderCode)}
          ${row('Nomor tagihan', data.invoiceCode)}
          ${row('Waktu bayar', data.paidAt)} ${row('Jumlah', data.amount, true)}
        </table>
        <p style="margin:0;font-size:13px;line-height:20px;color:#64748b">
          Kwitansi pembayaran terlampir di email ini.
        </p>
      `),
      attachments: [
        LOGO_ATTACHMENT,
        CHECK_ATTACHMENT,
        {
          filename: data.receipt.fileName,
          content: data.receipt.pdf,
          contentType: 'application/pdf',
        },
      ],
    };
  }
}
