import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';
import { LOGO_ATTACHMENT, mailLayout } from './mail-layout.js';

export interface PasswordReset {
  name: string;
  link: string;
  /** Masa berlaku tautan dalam menit. */
  minutes: number;
}

/** Tautan atur ulang password, berlaku sebentar dan hanya sekali pakai. */
@Injectable()
export class PasswordResetMail implements Mailable<PasswordReset> {
  render({ name, link, minutes }: PasswordReset) {
    return {
      subject: 'Atur ulang password akun Mamvir',
      html: mailLayout(html`
        <h1
          style="margin:0 0 12px;font-size:20px;line-height:28px;color:#0f172a"
        >
          Atur Ulang Password
        </h1>
        <p
          style="margin:0 0 12px;font-size:15px;line-height:24px;color:#334155"
        >
          Halo ${name},
        </p>
        <p
          style="margin:0 0 24px;font-size:15px;line-height:24px;color:#334155"
        >
          Kami menerima permintaan untuk mengatur ulang password akun Mamvir
          Anda. Klik tombol di bawah untuk membuat password baru.
        </p>
        <table
          role="presentation"
          cellpadding="0"
          cellspacing="0"
          style="margin:0 0 24px"
        >
          <tr>
            <td style="border-radius:8px;background:#7c3aed">
              <a
                href="${link}"
                style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px"
                >Atur Ulang Password</a
              >
            </td>
          </tr>
        </table>
        <p
          style="margin:0 0 12px;font-size:13px;line-height:20px;color:#64748b"
        >
          Tautan ini berlaku ${String(minutes)} menit dan hanya bisa dipakai
          sekali. Bila tombol tidak bisa diklik, salin alamat berikut ke
          browser:
        </p>
        <p
          style="margin:0 0 24px;font-size:13px;line-height:20px;word-break:break-all"
        >
          <a href="${link}" style="color:#7c3aed">${link}</a>
        </p>
        <p style="margin:0;font-size:13px;line-height:20px;color:#64748b">
          Tidak merasa meminta? Abaikan email ini, password Anda tidak akan
          berubah.
        </p>
      `),
      attachments: [LOGO_ATTACHMENT],
    };
  }
}
