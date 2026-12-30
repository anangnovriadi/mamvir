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
  link: string;
  receipt: { fileName: string; pdf: Buffer };
}

/** Bukti pembayaran yang masuk lewat Midtrans, dengan kwitansi PDF terlampir. */
@Injectable()
export class PaymentReceivedMail implements Mailable<PaymentReceived> {
  render(data: PaymentReceived) {
    const row = (label: string, value: string) => html`
      <tr>
        <td style="padding:6px 0;font-size:14px;color:#64748b">${label}</td>
        <td
          align="right"
          style="padding:6px 0;font-size:14px;font-weight:bold;color:#0f172a"
        >
          ${value}
        </td>
      </tr>
    `;
    return {
      subject: `${data.stageLabel} diterima - ${data.orderCode}`,
      html: mailLayout(html`
        <h1
          style="margin:0 0 12px;font-size:20px;line-height:28px;color:#0f172a"
        >
          ${data.stageLabel} Diterima
        </h1>
        <p
          style="margin:0 0 12px;font-size:15px;line-height:24px;color:#334155"
        >
          Halo ${data.name},
        </p>
        <p
          style="margin:0 0 20px;font-size:15px;line-height:24px;color:#334155"
        >
          Terima kasih, ${data.stageLabel.toLowerCase()} untuk
          ${data.serviceName} sudah kami terima. ${data.nextStep}
        </p>
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 24px;border-top:1px solid #e9e4f8;border-bottom:1px solid #e9e4f8"
        >
          ${row('Layanan', data.serviceName)}
          ${row('Kode pesanan', data.orderCode)}
          ${row('Nomor tagihan', data.invoiceCode)}
          ${row('Waktu bayar', data.paidAt)} ${row('Jumlah', data.amount)}
        </table>
        <table
          role="presentation"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 24px"
        >
          <tr>
            <td style="border-radius:8px;background:#7c3aed">
              <a
                href="${data.link}"
                style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px"
                >Lihat Pesanan</a
              >
            </td>
          </tr>
        </table>
        <p style="margin:0;font-size:13px;line-height:20px;color:#64748b">
          Kwitansi pembayaran terlampir di email ini dan juga bisa diunduh di
          menu Tagihan Saya.
        </p>
      `),
      attachments: [
        LOGO_ATTACHMENT,
        {
          filename: data.receipt.fileName,
          content: data.receipt.pdf,
          contentType: 'application/pdf',
        },
      ],
    };
  }
}
