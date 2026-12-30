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

/** WhatsApp admin, sama dengan kwitansi dan landing page. */
const WHATSAPP = '0858-1620-3961';

/** Bukti pembayaran yang masuk lewat Midtrans, dengan kwitansi PDF terlampir. */
@Injectable()
export class PaymentReceivedMail implements Mailable<PaymentReceived> {
  render(data: PaymentReceived) {
    const row = (label: string, value: string, last = false) => html`
      <tr>
        <td
          style="padding:12px 0;font-size:14px;line-height:20px;color:#64748b;${
            last ? '' : 'border-bottom:1px solid #f1f5f9'
          }"
        >
          ${label}
        </td>
        <td
          align="right"
          style="padding:12px 0;font-size:14px;line-height:20px;font-weight:bold;color:#0f172a;${
            last ? '' : 'border-bottom:1px solid #f1f5f9'
          }"
        >
          ${value}
        </td>
      </tr>
    `;
    return {
      subject: `${data.stageLabel} diterima - ${data.orderCode}`,
      html: mailLayout(html`
        <!-- tanda berhasil dan jumlah yang dibayar -->
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 24px"
        >
          <tr>
            <td align="center">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td
                    align="center"
                    width="48"
                    height="48"
                    style="width:48px;height:48px;border-radius:24px;background:#ecfdf5;font-size:24px;line-height:48px;color:#059669;font-weight:bold"
                  >
                    &#10003;
                  </td>
                </tr>
              </table>
              <p
                style="margin:16px 0 4px;font-size:14px;line-height:20px;color:#64748b"
              >
                ${data.stageLabel} berhasil
              </p>
              <p
                style="margin:0;font-size:28px;line-height:36px;font-weight:bold;color:#0f172a"
              >
                ${data.amount}
              </p>
              <p
                style="margin:4px 0 0;font-size:13px;line-height:20px;color:#64748b"
              >
                ${data.paidAt}
              </p>
            </td>
          </tr>
        </table>

        <p style="margin:0 0 8px;font-size:15px;line-height:24px;color:#334155">
          Halo ${data.name},
        </p>
        <p
          style="margin:0 0 24px;font-size:15px;line-height:24px;color:#334155"
        >
          Terima kasih, ${data.stageLabel.toLowerCase()} Anda untuk
          ${data.serviceName} sudah kami terima.
        </p>

        <!-- rincian pembayaran -->
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 24px;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0"
        >
          ${row('Layanan', data.serviceName)}
          ${row('Kode pesanan', data.orderCode)}
          ${row('Nomor tagihan', data.invoiceCode)}
          ${row('Jumlah dibayar', data.amount, true)}
        </table>

        <!-- langkah berikutnya -->
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 24px"
        >
          <tr>
            <td
              style="padding:16px;border-radius:8px;background:#f5f3ff;border:1px solid #ede9fe"
            >
              <p
                style="margin:0 0 4px;font-size:13px;line-height:20px;font-weight:bold;color:#6d28d9"
              >
                Langkah berikutnya
              </p>
              <p style="margin:0;font-size:14px;line-height:22px;color:#334155">
                ${data.nextStep}
              </p>
            </td>
          </tr>
        </table>

        <p style="margin:0 0 8px;font-size:13px;line-height:20px;color:#64748b">
          Kwitansi resmi terlampir di email ini dan juga bisa diunduh di menu
          Tagihan Saya.
        </p>
        <p style="margin:0;font-size:13px;line-height:20px;color:#64748b">
          Ada pertanyaan? Hubungi kami di
          <span style="white-space:nowrap">admin@mamvir.id</span> atau WhatsApp
          <span style="white-space:nowrap">${WHATSAPP}</span>.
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
